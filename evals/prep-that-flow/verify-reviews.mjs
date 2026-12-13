import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"

const read = async (file) => (await readFile(new URL(file, import.meta.url), "utf8")).replaceAll("\r\n", "\n")
const FOLLOW_UP_CASE = "resizable dispatch board"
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
assert.equal(run.followUp.name, FOLLOW_UP_CASE, "The follow-up must use the resizable dispatch board case")
assert(names.includes(FOLLOW_UP_CASE), "The tablet follow-up needs its paired review")
const compared = names.map(name => {
  const definition = cases.find(item => item.name === name)
  assert(definition, "Missing case definition for " + name)
  return definition
})
assert.equal(digest(JSON.stringify(compared)), run.sha256.caseDefinitions, "The scored prompts or criteria differ from this checkout")

// Replay only the recorded literal edits. Never change the installed instructions.
function reconstruct(source, edits, expectedHash, label) {
  for (const { find, replace } of edits) {
    assert(typeof find === "string" && find && typeof replace === "string", `Invalid ${label} replay edit`)
    const parts = source.split(find)
    assert.equal(parts.length, 2, `Expected exactly one match for the ${label} replay edit`)
    source = parts.join(replace)
  }
  assert.equal(digest(source), expectedHash, `Missing or mismatched ${label} instruction hash`)
  return source
}

const followUp = reconstruct(skill, run.replay.followUpFromBundle, run.sha256.followUpSkill, "follow-up")
const initial = reconstruct(followUp, run.replay.initialFromFollowUp, run.sha256.initialSkill, "initial")
assert.equal(digest(reference), run.sha256.platformReference, "The platform guide differs from the review input")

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

const scores = []
for (const entry of run.cases) {
  assert(["guided", "baseline"].includes(entry.firstPresented))
  scores.push([entry.name, "baseline", score(entry.name, entry.baseline), "guided", score(entry.name, entry.guided)])
}
scores.push(["Follow-up", FOLLOW_UP_CASE, score(FOLLOW_UP_CASE, run.followUp)])
const evidence = JSON.stringify({ cases: run.cases, followUp: run.followUp })
assert.equal(digest(evidence), run.sha256.proposalsAndScores, "The recorded proposals or scores have changed")

const [, , option, ...extra] = process.argv
assert(!extra.length && [undefined, "--print-initial", "--print-follow-up"].includes(option),
  "Usage: node verify-reviews.mjs [--print-initial|--print-follow-up]")
if (option) {
  process.stdout.write(option === "--print-initial" ? initial : followUp)
} else {
  console.log("Verified both instruction snapshots, the platform guide, cases and recorded scores")
  for (const result of scores) console.log(...result)
}
