import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"

const read = (file) => readFile(new URL(file, import.meta.url), "utf8")
const digest = (value) => createHash("sha256").update(value).digest("hex")
const [definitions, measurements, skill, reference] = await Promise.all([
  read("evals.json"),
  read("results/task-reviews.json"),
  read("../../skills/prep-that-flow/SKILL.md"),
  read("../../skills/prep-that-flow/references/platforms.md"),
])
const cases = JSON.parse(definitions).cases
const run = JSON.parse(measurements)
const names = run.cases.map(({ name }) => name)
assert(names.length > 0 && names.length === new Set(names).size, "Missing or duplicate comparison case")
assert(names.includes(run.followUp.name), "The follow-up must refer to a paired case")
const compared = names.map(name => {
  const definition = cases.find(item => item.name === name)
  assert(definition, "Missing case definition for " + name)
  return definition
})
assert.equal(digest(JSON.stringify(compared)), run.sha256.caseDefinitions, "The scored prompts or criteria differ from this checkout")

function checkIndices(indices, criteria, name) {
  assert(Array.isArray(indices), "Missing scores for " + name)
  assert.equal(new Set(indices).size, indices.length, "Duplicate score for " + name)
  for (const index of indices) {
    assert(Number.isInteger(index) && index >= 1 && index <= criteria.length, "Invalid criterion for " + name)
  }
}

function score(name, proposal) {
  const { expected, antiPatterns } = compared.find(item => item.name === name)
  assert.equal(typeof proposal.proposal, "string")
  const words = proposal.proposal.trim().split(/\s+/)
  assert(words[0] && words.length <= 110, "Invalid response length for " + name)
  checkIndices(proposal.missed, expected, name)
  checkIndices(proposal.antiPatterns, antiPatterns, name)
  const met = expected.length - proposal.missed.length
  return met + "/" + expected.length + " met, " + proposal.antiPatterns.length + " anti-patterns"
}

for (const entry of run.cases) {
  assert(["guided", "baseline"].includes(entry.firstPresented))
  console.log(entry.name, "baseline", score(entry.name, entry.baseline), "guided", score(entry.name, entry.guided))
}
console.log("Follow-up", run.followUp.name, score(run.followUp.name, run.followUp))

// Measurements describe a particular snapshot. A later edit does not invalidate a past run.
for (const [label, source] of [["followUpSkill", skill], ["platformReference", reference]]) {
  console.log(label, digest(source) === run.sha256[label] ? "matches the recorded source" : "differs from the recorded source")
}
