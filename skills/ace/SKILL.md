---
name: ace
description: Use only for an explicit Ace invocation or an existing Ace mission. Supports deliver, learn, explore and decide. Skip standalone completion reviews, ordinary work, and questions about the name or installation.
argument-hint: "[deliver|learn|explore|decide] <mission>"
license: MIT
compatibility: Works in Agent Skills-compatible coding agents. Durable state, hard guards, and automatic continuation require an optional host integration.
metadata:
  display-name: Ace
  summary: Keep using Ace commands and saved missions. Choose Check That Work for new completion reviews.
  status: deprecated
  areas: workflow, autonomy
---

# Ace

Continue the requested mission. Complete only when fresh evidence proves every agreed criterion or the user accepts specific gaps.

An explicit review grants no permission to edit or resume work.

## Identify the mission

Continue an existing Ace mission under its saved contract and limits. Start a mission only when the user explicitly requests Ace or its managed lifecycle. Otherwise use the normal workflow without creating mission state. A long task, an external wait or a standalone review does not activate Ace.

For a new request, use `bound-first` if the scope or finish line is unclear. Define an observable outcome before starting delivery. Use `ace-single` for one outcome or `ace-portfolio` for a fixed set of independently reviewable outcomes with a shared finish line.

For a small ordinary edit explicitly run with Ace, mention the likely overhead once and proceed with a proportionate brief. Infer `deliver`, `learn`, `explore`, or `decide` from intent without asking the user to choose a label.

## Use The Available Runtime Honestly

Prefer a structured Ace runtime when the host exposes one. Use its current-state view for routine recovery and retrieve full state or audit history only when needed.

Use the host's start, status, progress, revision, pause, resume, completion and cancellation controls. Clear only on explicit request. Revision and resume require the relevant user decision.

Map those operations to the host's exact tool names. Do not maintain a second prose copy of structured state.

When structured mission tools are absent, use `portable-lite`: keep the concise mission brief below in the conversation or task list. `portable-lite` does not provide durable persistence, hard transition guards, source-change detection, compaction hooks, or background continuation. State these limits when they affect the mission. Never simulate unsupported durability by expanding the prompt.

## Form The Contract

Before substantial implementation:

1. Inspect the environment and known failure baseline; record route and mode.
2. Write one outcome-based objective and scope snapshot.
3. Give each criterion a stable ID and one independently verifiable outcome. Split independently failing parts.
4. List every mandatory check per criterion. Where supported, declare the exact evidence method names before running them. Track missing checks even when the host only stores a prose plan.
5. Record constraints, exclusions, authorization, finite limits, and only necessary milestones.
6. Persist through runtime tools when available; otherwise use `portable-lite`.

Unless the user or runtime supplies tighter limits, default to 20 continuation cycles, 60 minutes, and 3 consecutive stalled iterations. Continuation cycles are automatically requested execution turns, not user messages or tool calls. Adjust limits only when scale requires it, and state the adjustment.

A `portable-lite` brief contains:

```text
Route, mode, objective, and scope:
Criteria and verification:
Baselines, dependencies, and milestones:
Constraints, authorization, and limits:
Current proof and blockers:
Next action:
```

Narrow open-ended objectives such as "keep improving" into an observable diagnostic, decision, or delivery outcome.

## Preserve Decision Ownership

The user owns purpose, priorities, consequential product or value judgments, and authorization for external, destructive, costly, private, or irreversible actions.

The agent owns inspection, a concrete contract proposal, routine reversible implementation decisions, execution, diagnosis, state updates, verification, and handoff.

Ask a question only when the answer can materially change the finish line, verification validity, a consequential judgment, safety or authorization, external impact, or an irreversible direction with meaningful rework. Otherwise inspect, infer local conventions, choose the safest reversible default, state material assumptions, and proceed.

Ask at the decision point. Ask one decision-ready question, recommend an option when technical, and continue independent safe work before pausing. Read [partnership.md](references/partnership.md) only when mission boundaries, learning, or decision ownership remain unclear.

## Plan Portfolios Conditionally

For `ace-single`, do not load portfolio guidance.

For `ace-portfolio`, read [portfolio.md](references/portfolio.md). Freeze the initial child-item list. Each child keeps a stable ID, outcome, state, dependencies, proof, and next action.

Default to one active child. Use two only when independent and shared-file ownership is explicit. Recheck a changed child and its dependents. Respect broader runtime invalidation. The parent needs proof or explicit qualification for every child and shared integration criterion.

Use milestones for independently shippable outcomes or a shared foundation. Record outcome, criterion IDs, file scope, verification, dependencies, and review unit. A delivery plan does not authorize branches, commits, pushes, deployments, or pull requests.

For `portable-lite`, preserve prior usage as given, measure current active work when practical, and label missing history unknown. Never infer timing from evidence timestamps. Read [mission-state.md](references/mission-state.md) only when a state decision cannot be made from the brief, such as an ambiguous revision, dependency transition, or recovery record. A structured runtime remains the source of truth when present.

## Execute Compactly

Choose the smallest action that advances an unmet criterion or reduces its highest risk. Inspect actual artifacts and outputs, follow project instructions, and keep unrelated findings outside the mission.

After failure, gather new evidence and change the hypothesis before retrying. Equivalent retries, edit-and-revert cycles, and narrative-only updates are stalls.

At each meaningful iteration record changed artifacts or findings, current evidence and affected criterion IDs, blockers or assumptions, the exact next action, and remaining budget.

Keep one current result per criterion and verification method, superseding older results into history. Routine recovery uses current constraints, criteria, proof, qualifications, limits, and next action. It never replays full audit history.

Split mixed requests by outcome. Apply `criterion-feedback` within scope and recheck affected results. Record an approved `mission-revision` before changing scope, required methods or constraints. Keep `separate-work` outside the mission. Answer `status-only` requests without changing the contract or resuming work.

## Preserve Agency By Mode

In `deliver` mode, make routine decisions and surface only consequential choices.

In `learn` mode, let the user make the requested architecture or reasoning decisions. Present focused tradeoffs, handle mechanical setup, agree on one lightweight observable demonstration such as explaining the design, and verify both artifact and demonstration without turning the mission into a quiz.

In `explore` mode, time-box investigation and finish with evidence, uncertainty, and a recommendation or decision path.

In `decide` mode, establish criteria first, compare viable options, expose uncertainty, and leave the final value judgment to the user.

## Enforce Limits

Check the active window before each meaningful cycle and after long operations. At 75%, report unmet criteria and the next bounded step. At 100%, stop with `limit-reached`; a warning does not extend the limit.

Pause or a terminal state freezes time. Resume requires a user decision, opens a new window, and preserves lifetime totals. Label missing history incomplete; an agent cannot authorize its own extension. Count implementation, diagnostic, and verification cycles, not routine reads or status calls. `portable-lite` has no background watchdog.

## Verify And Close

Read [evidence.md](references/evidence.md) only when authoritative proof is unclear, disputed, or being designed for a high-risk outcome. For straightforward criteria, use the least expensive authoritative check whose failure would contradict the claim.

Compare the final work to the original request and approved changes. Look for a missed case. Check the actual commands, filters, assertions and results for every required method. A passing subset leaves other checks unverified. Rerun stale checks, inspect the final diff and verify delegated claims independently.

Strict completion requires current passing proof for every criterion and completed milestone. Qualified closure also requires the affected criterion, exact limitation, decision reference, approver, and timestamp. `baseline-qualified` and `accepted-exception` are not `satisfied`. A changed criterion invalidates its proof and exception until checked or explicitly reconfirmed.

Use one terminal state:

- `completed`: all criteria have current proof, or qualified closure records every accepted exception alongside proven criteria;
- `paused`: user input or authorization is required;
- `blocked`: the same material blocker persists after bounded, changed attempts;
- `limit-reached`: the agreed time or continuation budget is exhausted;
- `cancelled`: the user ends the mission.

For any state except `completed`, report what is proven, what remains, the blocker or limit, and the smallest next action. Never present partial work as success.

```text
State:
Objective:
Criteria met: <criterion - fresh evidence>
Criteria unmet: <criterion - missing proof>
Accepted qualifications: <criterion - limitation and decision>
Blocker or limit:
Assumptions made:
Out of scope found:
Next action:
```

An objective grants no permission to commit, push, publish, deploy, spend money, expose secrets, delete resources, or bypass safeguards.
