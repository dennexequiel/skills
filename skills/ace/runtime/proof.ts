import type { AceState, Criterion, Evidence } from "./types"

export function evidenceCoverage(
  item: Criterion,
  evidence: Evidence[],
  sourceIdentity: string,
): { passed: boolean; missing: string[]; failed: string[] } {
  const required = new Set(item.requiredMethods)
  const outstanding = new Set(item.evidenceIDs)
  const failed: string[] = []
  for (const entry of evidence) {
    if (
      !outstanding.has(entry.id) ||
      entry.sourceIdentity !== sourceIdentity ||
      entry.invalidatedAt ||
      !entry.criterionIDs.includes(item.id)
    )
      continue
    if (entry.result === "failed") {
      failed.push(entry.method)
      required.delete(entry.method)
    }
    if (entry.result !== "passed") continue
    outstanding.delete(entry.id)
    required.delete(entry.method)
  }
  return {
    passed:
      item.evidenceIDs.length > 0 &&
      outstanding.size === 0 &&
      required.size === 0,
    missing: [...required],
    failed,
  }
}

export function criterionHasCurrentProof(
  state: AceState,
  item: Criterion,
): boolean {
  return (
    item.state === "satisfied" &&
    evidenceCoverage(item, state.currentEvidence, state.source.value).passed
  )
}
export function criterionHasCurrentException(
  state: AceState,
  item: Criterion,
): boolean {
  return (
    item.state === "accepted-exception" &&
    item.exception?.sourceIdentity === state.source.value &&
    item.exception.criterionText === item.text
  )
}

export function completionIssue(
  state: AceState,
  qualified: boolean,
): string | undefined {
  for (const item of state.criteria) {
    if (qualified && criterionHasCurrentException(state, item)) continue
    const { passed, missing, failed } = evidenceCoverage(
      item,
      state.currentEvidence,
      state.source.value,
    )
    if (failed.length)
      return `Criterion ${item.id} is ${item.state} with failed checks: ${failed.join(", ")}`
    if (missing.length)
      return `Criterion ${item.id} needs current passing evidence for ${missing.join(", ")}`
    if (!passed || item.state !== "satisfied")
      return `Criterion ${item.id} is ${item.state} and lacks current proof${qualified ? " or an explicit current exception" : ""}`
  }
  const incomplete = state.milestones.find((item) => {
    if (item.state !== "closed" || !item.verifiedAt) return true
    if (
      item.dependsOn.some(
        (dependency) =>
          state.milestones.find((candidate) => candidate.id === dependency)
            ?.state !== "closed",
      )
    )
      return true
    return item.criterionIDs.some((criterionID) => {
      const criterion = state.criteria.find(
        (candidate) => candidate.id === criterionID,
      )
      return (
        criterion === undefined ||
        (!criterionHasCurrentProof(state, criterion) &&
          !(qualified && criterionHasCurrentException(state, criterion)))
      )
    })
  })
  return incomplete
    ? `Milestone ${incomplete.id} is not closed and verified`
    : undefined
}
