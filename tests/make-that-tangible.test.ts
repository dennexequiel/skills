import { expect, test } from "bun:test"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import triggers from "../evals/make-that-tangible/triggers.json"
import { parseSkill, skillsDirectory } from "../scripts/skill-data"

const directory = join(skillsDirectory, triggers.skill)
const source = join(directory, "SKILL.md")
const skill = parseSkill(await readFile(source, "utf8"), directory, source)

test("offers explicit invocation without loading the skill for ordinary UI work", async () => {
  const metadata: unknown = Bun.YAML.parse(await readFile(join(directory, "agents/openai.yaml"), "utf8"))
  expect(metadata).toMatchObject({
    interface: {
      display_name: skill.displayName,
      default_prompt: expect.stringContaining(`$${skill.name}`),
    },
    policy: { allow_implicit_invocation: false },
  })
})

test("keeps soft skeuomorphism discoverable and independent of a flow review", async () => {
  expect(skill.areas).toEqual(["interface", "visual-design", "soft-skeuomorphism"])
  expect(skill.description).toMatch(/explicit/i)
  const flow = await readFile(join(skillsDirectory, "prep-that-flow", "SKILL.md"), "utf8")
  expect(flow).not.toContain(skill.name)
  expect(skill.content).not.toContain("prep-that-flow")
  const explicitRequest = /make[- ]that[- ]tangible|soft skeuomorphi|physical metaphor/i
  for (const prompt of triggers.positive) expect(prompt).toMatch(explicitRequest)
})
