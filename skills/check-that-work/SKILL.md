---
name: check-that-work
description: Verify existing work against the original request, issue, acceptance criteria or handoff. Use for a completion audit, a disputed "done" claim, or an explicit request to track and prove requirements during delivery. Skip routine edits, general code review, brainstorming, and status questions that need no fresh checks. Leave existing missions with the skill that manages them.
license: MIT
metadata:
  display-name: Check That Work
  summary: Check each requested outcome against the final work. Show what passed, what failed, and what still needs proof.
  status: experimental
  areas: workflow, verification
---

# Check That Work

Answer the user's question first. Can they rely on the work for the purpose they described? Lead with the gap that most affects that decision.

## Establish the assignment

- **Review** is the default. Inspect the work and run permitted checks. Leave the deliverable, tests, requirements and mission state untouched. Use a disposable copy for checks that write files. Report the smallest fix or missing check. A request to verify grants no permission to repair, publish, spend, or contact external services.
- **Delivery** requires an explicit request to implement or fix. Track the same outcomes during the work. Repair in scope, then verify again. Respect the user's limits and stop conditions.
- For a status request about a running mission, consult its current record. Use Ace for existing Ace missions. Do not start, replace, resume or close someone else's mission to perform a review.

## Recover the requirements

1. Read the original request, approved changes and project instructions before relying on a handoff. Identify the exact artifact or revision under review. If the target or success condition is missing, inspect available context first. Ask only for what would change the verdict.
2. Split independently failing behaviors into separate rows, including exclusions and promises to preserve existing behavior. Keep the user's scope fixed. Separate new suggestions from requirements.
3. For each row, name every required check before reviewing the results. Include checks the user or project mandates. If no method is prescribed, choose the smallest observation that would expose a broken result. One check can support several rows only where its assertions cover them.

Use a short working list of outcome, required checks, current evidence and gaps. Reuse a supplied checklist or an active delivery record. Keep it in context unless the user requests a saved handoff or an authorized runtime manages one.

## Try to disprove completion

Read the actual diff or artifact independently of the implementation summary. Look for one plausible way a passing result could hide a missed requirement. Exercise that case when permitted. For example, a CSV exporter can pass plain-field tests while splitting a quoted comma into two fields.

- Inspect the command, selection filters, assertions, skipped cases and exit result. A passing subset leaves the rest unverified. A build alone cannot demonstrate an interactive flow.
- Compare the checked revision and relevant inputs with the final artifact, including local edits, fixtures and configuration. After an interruption, check what changed. Rerun affected checks after the last relevant edit. If a runtime invalidates a wider set, honor that boundary.
- Treat a worker's report or saved log as a lead. Verify what it covers. Use a separate reviewer only when authorized. Give them the request and artifact without steering them toward a verdict, then verify their findings.
- When a required check is unavailable, report the exact gap. Preserve failures even when they predate the work. Only a specific user decision can defer an outcome. Record its limits and reference separately from passing results.
- Keep the verdict consistent with the evidence in the summary and next steps. A scheduled check with no recorded result is unverified. Say "I found no confirmation" unless you have evidence that it ran, failed or never happened.

## Report what holds

Use the minimum detail needed to reproduce the finding. For several outcomes, use a table with one row per requirement and include the decisive command, artifact location or observation.

| Result | Meaning |
| --- | --- |
| Verified | Every required check passed on the relevant final inputs. |
| Failed | Current evidence contradicts the requirement. |
| Stale | Evidence covers different inputs and needs a fresh check. |
| Unverified | A required check is missing, skipped, inconclusive or blocked. |
| Deferred | The user explicitly accepted this specific gap. Keep the underlying result visible. |

Lead with any failure, stale result or missing check. Include what would resolve it. Say the work meets the request only if every outcome is verified. With accepted gaps, name them in the verdict. Finishing a review does not certify the deliverable.

For delivery, keep working on actionable gaps within authorization. If a blocker, limit or user decision stops work, give the evidence so far and the smallest next step. Never relax a requirement to finish.
