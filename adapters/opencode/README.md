# OpenCode installation

The installer provides [Check That Work](../../skills/check-that-work/README.md) for completion reviews and [Ace](../../skills/ace/README.md) for existing workflows. Both versions get both commands.

**OpenCode 2 runs the portable workflows.** It [uses a different plugin API](https://opencode.ai/docs/migrate-v1/). The installer leaves existing plugins, package configuration and saved missions untouched. Use OpenCode 1 with the adapter to operate saved missions.

**OpenCode 1 includes the Ace automation adapter.** It provides the following capabilities.

- project-and-session-scoped durable state,
- criterion state, source-linked evidence, and audited user decisions,
- explicit start, status, progress, pause, resume, completion, revision, qualification, cancel, and clear tools,
- bounded automatic continuation after idle events,
- state restoration during context compaction,
- duplicate idle-event protection.

State is stored under `${XDG_STATE_HOME:-~/.local/state}/opencode/ace/`. Automatic continuation requires the OpenCode TUI or server process to remain active; a one-shot `opencode run` process can exit before a queued continuation executes.

State parsing, completion checks, current-state projection, evidence replacement, source-change invalidation, qualification-driven milestone closure, and reverse dependency invalidation live in the host-independent Ace runtime. The installer bundles its public barrel into the single discovered `plugins/ace.ts` file, so installed paths and OpenCode discovery remain unchanged. Tool schemas, storage, lifecycle events, continuation, and the remaining transitions stay in the adapter.

The adapter stores the mission scope in the objective or constraints. Portfolio items use milestones linked to criteria. Changing the item list requires an audited `ace_revise` decision.

## Install

Use Bun to install the bundle. For a single portable skill, follow its installation guide instead.

```sh
git clone https://github.com/dennexequiel/skills.git
cd skills
bun run install:opencode
```

The installer checks `opencode --version`. On OpenCode 1 or when staging without an installed CLI, it verifies the pinned `@opencode-ai/plugin` version and installs it if absent. A conflicting version stops installation. Restart OpenCode after installation.

The installer lists conflicts before writing. Review all destinations before replacing the managed directories and commands. Replacement drops files absent from the checkout, including local edits inside those directories.

```sh
bun run install:opencode --force
```

Run the host-level smoke test after installation:

```sh
bun run smoke:opencode
```

The smoke check stages both skills and commands in temporary directories. On OpenCode 2 it verifies discovery through a temporary local server without calling a model. On OpenCode 1 it invokes the adapter through the configured provider and checks the source hash in a native status event. The provider check has a two-minute timeout.

## Commands

Reviews do not initiate a mission. Use `/check-that-work` to review a handoff and `/ace` to request a mission. The persistent controls require OpenCode 1.

```text
/check-that-work Compare this branch with the original issue. No edits.
/ace <objective>
/ace --max-turns 30 --max-minutes 90 --max-stalls 3 <objective>
/ace status
/ace pause <reason>
/ace resume <next action>
/ace complete
/ace cancel <reason>
/ace clear
```

## OpenCode 1 execution limits

The automation adapter defaults to 20 automatic continuations, 60 minutes, and 3 consecutive stalls. Runtime limits bound execution; they do not weaken the mission's acceptance criteria.

The time allowance applies to an active execution window. State operations and host tool boundaries check the deadline at 100% of the allowance. Status reports a warning at 75%. A boundary check cannot interrupt a command already running or stop host reasoning between operations. On the next boundary, the adapter records `limit-reached` and rejects further implementation.

Persisted windows have unique IDs and cannot overlap or end before they start. Every prior window is closed. The last window is open exactly when the mission is active. Invalid combinations are rejected before state operations so a malformed record cannot freeze an active budget or accrue paused time.

Status and handoff controls remain available after a limit. A resume requires the actual user's decision and opens a finite window while preserving lifetime accounting. Paused time does not consume execution time. Closing an already verified mission with accepted qualifications does not require a resume.

Paused and blocked missions also reject ordinary host tools. Mission controls remain available to inspect state, record decisions, and resume authorized work. A pause cannot bypass an exhausted window.

| Counter | Meaning |
| --- | --- |
| Automatic continuations | Host-scheduled continuation turns, separate from user messages and progress calls. |
| Iterations | Reported implementation, diagnostic, or verification cycles. |
| Stalls | Consecutive iterations without material progress. Equivalent evidence on unchanged source is insufficient to reset this count. |
| Resumptions | User-authorized execution windows after the initial window. |

## Criteria And Evidence

For mandatory checks, use explicit criteria with a nonempty list of unique `requiredMethods`. Each method needs a current passing record with the same name on that criterion. For example, a passing focused test alone leaves the full suite open.

```json
{
  "objective": "Verify CSV field preservation",
  "criteria": [
    { "id": "C1", "text": "Export preserves field contents", "requiredMethods": ["focused", "full-suite"] }
  ],
  "verificationPlan": ["Run the focused regression and the full suite"]
}
```

The free-text `verificationPlan` is guidance. Criteria without required methods, including saved missions, use their recorded evidence and require manual comparison to the plan. An approved revision that omits `requiredMethods` retains them for an existing ID. Changing the set retires its evidence and invalidates its exception and dependent milestones. A named exception still needs explicit approval for qualified closure.

`ace_start` assigns `C1`, `C2`, and subsequent IDs to string acceptance criteria, or accepts explicit criterion records. A criterion represents one independently verifiable result. Optional milestones link criteria to outcomes, file scope, verification, dependencies, and proposed review units. The delivery plan records authorization; it grants none.

Completed and cancelled missions retain their recorded source, criteria, proof, and execution windows. Status describes that terminal snapshot; later checkout edits do not reopen it or block ordinary work. A new mission captures a fresh source identity. Cancellation cannot replace an existing completed or cancelled result.

Use `ace_progress` to record structured evidence against criterion IDs. Each record identifies its verification method, result, concise summary, and checked source. The adapter adds an evidence ID and timestamp. Repeated results for the same criterion and method replace current evidence while preserving audit history. Current criteria and evidence remain separate from historical notes.

For example, after capturing `source.value` from `ace_status` with `detail=current` and running the check against that source:

```json
{
  "summary": "CSV integration is verified",
  "sourceIdentity": "<checked source.value>",
  "evidence": [
    {
      "criterionIDs": ["C1"],
      "method": "bun test",
      "result": "passed",
      "summary": "CSV integration assertions pass for the required field cases"
    }
  ],
  "madeProgress": true,
  "nextAction": "Verify the next unmet criterion"
}
```

`madeProgress` alone cannot establish material progress. Repeating the same evidence against unchanged source does not reset stalls. `ace_complete` takes a final verification summary after structured proof is recorded; free-form `criterionEvidence` strings do not establish completion.

Capture source identity before a check and confirm it afterward. The checked identity must match the source associated with the evidence. Recording a passing result against a newer source cannot make an earlier check fresh. Git freshness covers the worktree, including untracked source files. The policy is conservative: a worktree change can invalidate proof even when a particular check does not exercise that file. External environments and ignored files need explicit verification.

Outside Git, start with `sourceIdentity: { value, freshnessPolicy }` describing a checked artifact revision and how the caller detects changes. Use `ace_status` with the checked revision string in `sourceIdentity` whenever that artifact changes. The adapter persists this identity for later controls; it cannot detect manual artifact changes itself.

The adapter validates evidence structure and source identity. It cannot establish that the agent executed the named check, interpreted its output correctly, or recorded a real user decision. Those remain responsibilities of the agent and reviewer.

## Revisions And Completion

| Operation | Requirement |
| --- | --- |
| `ace_revise` | Record the actual user decision, reason, and approver for a contract change. Invalidate affected proof, exceptions, milestones, and their reverse dependents while preserving unrelated closed milestones. |
| `ace_accept_exception` | Record the criterion, exact limitation, user decision, approver, and decision timestamp. |
| `ace_complete` | Every criterion has fresh passing proof and all milestones are complete. |
| `ace_close_with_qualifications` | Each criterion is proven or has a current, explicit user-accepted qualification. Preserve accepted limitations in the final state. |

A known baseline is not user approval. An external dependency is not delivered merely because the mission closes. A source or criterion change invalidates the associated qualification until the user reconfirms it. Qualified closure can operate directly from a paused or limited mission when no additional implementation is needed.

An evidence result of `baseline-qualified` leaves its criterion unmet until `ace_accept_exception` records approval. The adapter represents accepted baselines as `accepted-exception` criteria with the exact baseline in the limitation. Every affected verification method requires fresh evidence after a contract revision, including when source files are unchanged. Retired criterion IDs remain reserved for their historical meaning.

Resume, revision, acceptance, and qualified-close calls carry `decisionReference`, `approver`, and `decidedAt`. Capture those from the actual user decision; the adapter's recording timestamp is separate. A decision reference can identify the user message or quote the specific approval. An existing authorization needs recording, not a repeated permission request.

## Status And Recovery

`ace_status` defaults to a summary under 4 KiB, including the objective, criterion counts, budget, blockers, and next action. Explicit `detail` values expose `current`, `criteria`, `full`, or `audit` output. State-changing tools also return compact summaries.

`current` contains the complete current contract, constraints, criteria, proof, qualifications, milestones, source identity, execution window, and lifetime totals. Compaction and automatic continuation use this same view. Its size follows current mission complexity; it has no fixed cap that could truncate authorization or unresolved obligations. Superseded evidence, retired criteria, historical windows, and audit entries remain available through explicit `full` or `audit` reads.

The state schema has its own version. Version-1 missions retain their contract and historical notes during migration. Unstructured notes cannot become fresh criterion proof or accepted exceptions automatically. Verify migrated criteria before completion, and consult the full state for migration qualifications.
