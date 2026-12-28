import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import catalog from "../catalog.json"
import record from "../evals/prep-that-flow/results/task-reviews.json"

const root = resolve(import.meta.dir, "..")
const evaluations = "evals/prep-that-flow"

async function verify(measurements: unknown, ...args: string[]) {
  const checkout = await mkdtemp(join(tmpdir(), "flow-review-"))
  try {
    for (const dir of [evaluations, "skills/prep-that-flow"]) {
      await cp(join(root, dir), join(checkout, dir), { recursive: true })
    }
    await writeFile(join(checkout, evaluations, "results/task-reviews.json"), JSON.stringify(measurements))
    const result = spawnSync("node", [join(checkout, evaluations, "verify-reviews.mjs"), ...args], {
      cwd: tmpdir(),
      encoding: "utf8",
    })
    if (result.error) throw result.error
    return result
  } finally {
    await rm(checkout, { recursive: true, force: true })
  }
}

describe("Prep That Flow review evidence", () => {
  test("publishes the evaluated UI flow skill at its stable install path", () => {
    expect(catalog.skills.find(skill => skill.name === "prep-that-flow")).toMatchObject({
      path: "skills/prep-that-flow",
      status: "stable",
      areas: expect.arrayContaining(["interface", "interaction-design"]),
    })
  })

  test("replays both recorded inputs outside the repository without Git history", async () => {
    const [initial, followUp] = await Promise.all([
      verify(record, "--print-initial"),
      verify(record, "--print-follow-up"),
    ])
    expect(initial.status).toBe(0)
    expect(followUp.status).toBe(0)
    expect(createHash("sha256").update(initial.stdout).digest("hex")).toBe(record.sha256.initialSkill)
    expect(createHash("sha256").update(followUp.stdout).digest("hex")).toBe(record.sha256.followUpSkill)
  })

  test("withholds output if the original fingerprint is missing or incorrect", async () => {
    for (const initialSkill of [undefined, record.sha256.followUpSkill]) {
      const result = await verify({ ...record, sha256: { ...record.sha256, initialSkill } }, "--print-initial")
      expect(result.status).toBe(1)
      expect(result.stderr).toContain("initial instruction hash")
      expect(result.stdout).toBe("")
    }
  })

  test("rejects a follow-up assigned to a different case with the same number of criteria", async () => {
    const followUp = { ...record.followUp, name: "pending dispatch on return" }
    const result = await verify({ ...record, followUp })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain("resizable dispatch board")
  })

  test("rejects an altered score even when the criterion index is valid", async () => {
    const followUp = { ...record.followUp, missed: [1] }
    const result = await verify({ ...record, followUp })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain("recorded proposals or scores")
  })
})
