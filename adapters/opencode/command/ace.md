---
description: Own a bounded mission until verified completion or a defined stop condition
agent: build
---

Load and obey the `ace` skill.

Interpret this Ace request according to that skill:

$ARGUMENTS

Check for the Ace tools before using mission controls. If absent, use the portable workflow for a new request. For a saved mission, report that its state and controls are unavailable. Never simulate a resume or start a replacement mission. The tool instructions below apply only when the adapter is present.

For a new mission, list every mandatory check in its criterion's `requiredMethods`. Record each result under that exact `evidence.method` name. Compare the prose `verificationPlan` with actual output before closure, including for saved missions without named checks.

When starting a mission, inspect context, resolve only consequential ambiguity, define independently verifiable criteria and their evidence, and plan criterion-linked milestones when work spans independent review units. Put the route and scope snapshot in the objective or constraints so the current adapter preserves them. For a portfolio, record the exact child list and model each child or shared foundation as a criterion-linked milestone. Call `ace_start` and begin execution in this turn.

Classify new user input against the active contract as criterion feedback, a mission revision, separate work, or status-only. Use `ace_revise` before changing a finish line or portfolio child list. Do not let a live tracker view silently expand persisted state.

Use `ace_status`, `ace_progress`, `ace_pause`, `ace_resume`, `ace_cancel`, and `ace_clear` for their matching controls. Status defaults to a summary. Use `detail=current` for checked source identity and recovery with the complete current contract and constraints. Request detailed criteria or historical `full` and `audit` views when needed. Do not reload audit history on each continuation.

Read the current source identity before verification and provide the checked identity with structured evidence. Source changes in unfinished missions require fresh checks. Completed and cancelled status describes the recorded terminal snapshot; later work starts a new mission when needed. Record evidence during execution, not only when completing the mission.

Use `ace_revise` and `ace_accept_exception` only to record actual user decisions. Include the decision reference and approver. A user-authorized resume opens a finite execution window and preserves prior windows. A request to complete triggers a fresh audit and `ace_complete`; it never bypasses evidence requirements. Use `ace_close_with_qualifications` only when each unmet criterion has a current user-accepted qualification. A paused or limited mission can close directly without resuming implementation.
