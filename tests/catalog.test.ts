import { expect, test } from "bun:test"
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { repositoryRoot, type SkillStatus } from "../scripts/skill-data"

test("regeneration moves a skill between catalogs without leaving stale rows or empty tables", async () => {
  const root = await mkdtemp(join(tmpdir(), "skill-catalog-"))
  const readme = join(root, "README.md")
  const guide = join(root, "docs/deprecated-skills.md")
  const source = join(root, "skills/sample/SKILL.md")
  const generate = (...args: string[]) =>
    Bun.spawnSync([process.execPath, "scripts/generate-catalog.ts", ...args], { cwd: root })
  const setStatus = (status: SkillStatus) => writeFile(source, `---
name: sample
description: Review a sample.
metadata:
  display-name: Sample
  summary: Follow the sample guide.
  areas: interface, interaction-design, usability
  status: ${status}
---
# Sample
`)
  try {
    await Promise.all(["scripts", "skills/sample", "docs"].map(dir => mkdir(join(root, dir), { recursive: true })))
    await Promise.all([
      ...["skill-data.ts", "generate-catalog.ts"].map(file =>
        copyFile(join(repositoryRoot, "scripts", file), join(root, "scripts", file))),
      writeFile(readme, "# Skills\n\n<!-- catalog:start -->\n<!-- catalog:end -->\n"),
      setStatus("deprecated"),
    ])

    expect(generate("--write").exitCode).toBe(0)
    expect(generate().exitCode).toBe(0)
    const inactive = await readFile(readme, "utf8")
    expect(inactive).toContain("(docs/deprecated-skills.md)")
    expect(inactive).not.toContain("sample")
    expect(inactive).not.toContain("| Skill |")
    expect(await readFile(guide, "utf8")).toContain("[Sample](../skills/sample/)")
    expect((await Bun.file(join(root, "catalog.json")).json()).skills).toEqual([])

    await writeFile(guide, "# Stale guidance")
    const stale = generate()
    expect(stale.exitCode).not.toBe(0)
    expect(stale.stderr.toString()).toContain("docs/deprecated-skills.md is stale")
    await setStatus("stable")
    expect(generate("--write").exitCode).toBe(0)
    expect(generate().exitCode).toBe(0)
    const active = await readFile(readme, "utf8")
    expect(active).toContain("| Skill | Tags |")
    expect(active).toContain("[Sample](skills/sample/) | UI · Interaction design · Usability |")
    const catalog = await Bun.file(join(root, "catalog.json")).json()
    expect(catalog.skills[0].areas).toEqual(["interface", "interaction-design", "usability"])
    expect(active).not.toContain("deprecated-skills")
    const empty = await readFile(guide, "utf8")
    expect(empty).not.toContain("sample")
    expect(empty).not.toContain("| Skill |")
    expect((await Bun.file(join(root, "docs/deprecated-skills.json")).json()).skills).toEqual([])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
