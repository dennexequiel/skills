import { expect, test } from "bun:test"
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import catalog from "../catalog.json"
import deprecatedCatalog from "../docs/deprecated-skills.json"
import pluginManifest from "../.claude-plugin/plugin.json"
import manifest from "../package.json"
import { repositoryRoot } from "../scripts/skill-data"

const names = ["check-that-work", "ace"]

test("the handoff exercise exposes a false pass when a filtered run skips quoted fields", async () => {
  const source = join(repositoryRoot, "evals/ace/efficiency/fixtures/csv")
  const cwd = await mkdtemp(join(tmpdir(), "check-that-work-export-"))
  const run = (...args: string[]) => Bun.spawnSync([process.execPath, "test", "format.test.mjs", ...args], { cwd })
  try {
    await Promise.all([
      copyFile(join(source, "format.mjs"), join(cwd, "format.mjs")),
      copyFile(join(source, "format.test.mjs.fixture"), join(cwd, "format.test.mjs")),
    ])
    expect(run("-t", "plain and empty CSV fields").exitCode).toBe(0)
    const full = run()
    expect(full.exitCode).toBe(1)
    expect(full.stderr.toString()).toContain("embedded separators stay inside their field")
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
})

test("lists the review skill for new work and preserves the compatibility installation", async () => {
  const review = catalog.skills.find((skill) => skill.name === "check-that-work")
  const legacy = deprecatedCatalog.skills.find((skill) => skill.name === "ace")
  expect(review).toMatchObject({
    displayName: "Check That Work",
    status: "experimental",
    path: "skills/check-that-work",
    areas: ["workflow", "verification"],
  })
  expect(legacy).toMatchObject({ path: "skills/ace", status: "deprecated" })
  expect(catalog.skills.some((skill) => skill.name === "ace")).toBe(false)
  const compatibility = await readFile(join(repositoryRoot, "docs/compatibility.md"), "utf8")
  for (const name of names) {
    const skill = join(repositoryRoot, "skills", name)
    const readme = await readFile(join(skill, "README.md"), "utf8")
    expect(readme).toContain("--skill check-that-work")
    expect(readme).toContain("--skill ace")
    const pluginCommand = `/${pluginManifest.name}:${name}`
    expect(readme).toContain(pluginCommand)
    expect(compatibility).toContain(pluginCommand)
    expect(compatibility).toContain(
      `](../skills/${name}/) | OpenCode 2 | Yes | Yes (\`bun run smoke:opencode\`) | No |`,
    )
  }
})

for (const major of [1, 2]) {
  test(`OpenCode ${major} installs and upgrades both commands without losing saved work`, async () => {
    const temporary = await mkdtemp(join(tmpdir(), "skills-opencode-"))
    const config = join(temporary, "config")
    const state = join(temporary, "state")
    const saved = join(state, "opencode/ace/project--session.json")
    const plugin = join(config, "plugins/ace.ts")
    const packagePath = join(config, "package.json")
    const installer = (...args: string[]) =>
      Bun.spawnSync([process.execPath, "scripts/install-opencode.ts", ...args], {
        cwd: repositoryRoot,
        env: {
          ...Bun.env,
          PATH: [temporary, Bun.env.PATH].join(delimiter),
          OPENCODE_CONFIG_DIR: config,
          XDG_STATE_HOME: state,
        },
      })
    const verifyInstall = async () => {
      for (const name of names) {
        const dir = join("skills", name)
        const source = join(repositoryRoot, dir)
        const target = join(config, dir)
        const files = await readdir(source, { recursive: true })
        expect((await readdir(target, { recursive: true })).sort()).toEqual(files.sort())
        expect(await readFile(join(target, "SKILL.md"), "utf8")).toBe(await readFile(join(source, "SKILL.md"), "utf8"))
        const command = await readFile(join(config, "commands", name + ".md"), "utf8")
        expect(command).toBe(await readFile(join(repositoryRoot, "adapters/opencode/command", name + ".md"), "utf8"))
        expect(command).toContain(`\`${name}\` skill`)
      }
    }
    try {
      const version = major === 1 ? "1.18.20" : "opencode v2.5.1"
      await writeFile(join(temporary, "opencode"), `#!/bin/sh\necho "${version}"\n`, { mode: 0o755 })
      const help = installer("--help")
      expect(help.exitCode).toBe(0)
      expect(help.stdout.toString()).toContain("Usage: bun run install:opencode [--force]")
      expect(await readdir(temporary)).toEqual(["opencode"])
      await Bun.write(saved, "paused mission")
      if (major === 1) {
        await Bun.write(
          packagePath,
          JSON.stringify({
            dependencies: { "@opencode-ai/plugin": manifest.devDependencies["@opencode-ai/plugin"] },
          }),
        )
      }
      const first = installer()
      expect(first.exitCode, first.stderr.toString()).toBe(0)
      await verifyInstall()
      if (major === 1) {
        const bundle = await readFile(plugin, "utf8")
        expect(bundle).toContain("function parseAceState")
        expect(bundle).not.toContain("../../../skills/ace/runtime/index.ts")
      } else {
        expect(await Bun.file(plugin).exists()).toBe(false)
        expect(await Bun.file(packagePath).exists()).toBe(false)
        await Bun.write(plugin, "user-managed plugin")
      }
      const existing = await readFile(plugin, "utf8")
      const conflict = installer()
      expect(conflict.exitCode).not.toBe(0)
      for (const name of names) {
        expect(conflict.stderr.toString()).toContain(`commands/${name}.md`)
        expect(conflict.stderr.toString()).toContain(`skills/${name}`)
      }
      await Bun.write(join(config, "skills/ace/references/routing.md"), "obsolete")
      await Bun.write(join(config, "skills/check-that-work/obsolete.md"), "obsolete")
      const upgrade = installer("--force")
      expect(upgrade.exitCode, upgrade.stderr.toString()).toBe(0)
      await verifyInstall()
      expect(await readFile(plugin, "utf8")).toBe(existing)
      expect(await readFile(saved, "utf8")).toBe("paused mission")
    } finally {
      await rm(temporary, { recursive: true, force: true })
    }
  })
}
