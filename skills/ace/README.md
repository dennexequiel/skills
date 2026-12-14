# Ace

For new completion reviews, use [Check That Work](https://github.com/dennexequiel/skills/tree/main/skills/check-that-work). It compares a deliverable with the original request and reports missing checks.

Ace is the compatibility skill for bounded missions. Existing users can keep their installation, commands and saved OpenCode state. Finish active missions with Ace. To add the review workflow alongside it, run `npx skills add dennexequiel/skills --skill check-that-work` or use the OpenCode bundle. No uninstall, reset or state transfer is required.

## Install

Choose the package runner already available on your machine:

```sh
# Node.js
npx skills add dennexequiel/skills --skill ace

# Bun
bunx skills add dennexequiel/skills --skill ace
```

Choose one command. This installs Ace and its bundled references without an automation adapter. OpenCode 2 supports this portable workflow. The OpenCode 1 adapter bundles the skill with `/ace`, durable state and automatic continuation.

To install Ace globally for Claude Code without interactive prompts:

```sh
npx skills add dennexequiel/skills --skill ace --agent claude-code --global --yes
```

To reinstall Ace for Codex and Claude Code from a local repository checkout, run this from the repository root:

```sh
bunx skills add . --skill ace --global --agent codex claude-code --yes
```

This installs the checked-out branch's skill. Start a fresh agent session to load it. OpenCode adapter reinstalls use `bun run install:opencode --force` from the same checkout, followed by an OpenCode restart.

## Use

Invoke Ace explicitly to start a bounded mission. Existing missions retain their scope, limits and current evidence. Choose a mode only if you want to specify it.

In Claude Code, use `/ace` for a standalone installation or `/dennexequiel-skills:ace` for the collection plugin.

```text
/ace deliver <mission>
/ace learn <mission>
/ace explore <mission>
/ace decide <mission>
```

Invocation syntax varies by host; see the live repository [compatibility matrix](https://github.com/dennexequiel/skills/blob/main/docs/compatibility.md).

- `deliver` owns routine execution through verified completion.
- `learn` leaves the architecture and reasoning decisions to the user while building.
- `explore` time-boxes investigation and ends with evidence and a recommendation.
- `decide` compares viable options while leaving the final value judgment to the user.

## Lifecycle

A mission has states between start and finish. What the host gives you depends on whether an automation adapter is installed.

| Action | Portable-lite | With the OpenCode 1 adapter |
| --- | --- | --- |
| Start a mission | Invoke with a mission and optional mode | `/ace <objective>` |
| See current state | Ask for mission status | `/ace status` |
| Record progress | Happens in the mission brief | Ace records it through `ace_progress`; no user command |
| Pause for input | Ace reports `paused` and stops | `/ace pause <reason>` |
| Resume | Authorize the next bounded execution window | `/ace resume <next action>` |
| Finish | Ace reports `completed` with evidence | `/ace complete` |
| Close with qualifications | Accept specific limitations in the mission brief | Ask Ace to record the decisions and close with qualifications |
| Revise the contract | Record the approved change and affected criteria | Ask Ace to record the revision and its user decision |
| Abandon | Ace reports `cancelled` | `/ace cancel <reason>` |
| Discard stored state | Use the host's conversation or task-list controls; there is no separate Ace-managed store | `/ace clear` |

Execution limits are set at start time. The portable defaults are 20 continuation cycles, 60 minutes, and 3 consecutive stalled iterations. The adapter accepts overrides:

```text
/ace --max-turns 30 --max-minutes 90 --max-stalls 3 <objective>
```

Limits bound execution only. They never lower the mission's acceptance criteria, so hitting one produces a `limit-reached` handoff rather than a completion claim.

At 75% of the time allowance, Ace reports remaining work. At the agreed deadline, it stops implementation. A resume preserves the prior window and lifetime totals. The adapter checks operation boundaries; it cannot interrupt a host command already in progress.

Without an adapter, Ace uses `portable-lite`: a concise mission brief in the conversation or host task list. Recovery depends on the host restoring that record. It provides no durable persistence, hard transition guards, automatic source-change detection, compaction recovery, or background continuation.

## Partnership

Ace is intentionally not a generic "be autonomous" prompt. It separates responsibilities:

- The user owns purpose, priorities, consequential tradeoffs, and authorization.
- The agent owns discovery, routine implementation decisions, progress tracking, verification, and transparent handoff.

An Ace mission records its route, mode, objective, frozen scope, criterion IDs, verification, known baselines, constraints, limits, current state, and next action. Portfolio missions snapshot exact child items instead of following a live queue. New input is classified as criterion feedback, an approved mission revision, separate work, or a status request. Missions spanning independent review units also record milestones, dependencies, file ownership, and a proposed delivery plan. Planning a branch or commit grants no permission to create it.

Each criterion keeps current proof separate from history. The OpenCode 1 adapter tracks the whole Git worktree, so even an unrelated edit can invalidate proof during a mission. Strict completion requires fresh passing evidence for every criterion. Qualified closure records the user's acceptance of each named gap separately. Completed and cancelled missions retain their original source and evidence.

Ace asks only when an answer can materially change the outcome, evidence, risk, direction, or authorization. Existing user authorization remains in force.

## Compatibility

The portable workflow uses the conversation or task list. The optional runtime checks saved state, source identities and evidence for declared methods.

The [OpenCode Automation Adapter](https://github.com/dennexequiel/skills/tree/main/adapters/opencode) installer includes both skills and commands. [OpenCode 2 has a different plugin API](https://opencode.ai/docs/migrate-v1/), so its installation is portable. Keep an OpenCode 1 setup available to finish saved missions.

## Limitations

- Ace needs an observable finish line. Ordinary tasks default to the normal workflow; explicit Ace requests can use a proportionate mission brief. Passive brainstorming and indefinite improvement need a bounded outcome before execution.
- The core skill does not add durable state or automatic continuation when a host lacks those capabilities.
- Structured evidence records do not prove that an agent executed a check. Review the actual command output or artifact.
- A prose plan needs manual comparison against the results. When the runtime supports required methods, list each mandatory check on its criterion to enforce coverage.
- Token efficiency depends on the model, harness, and mission. Recovery retains the current contract and proof while historical records stay available separately. Efficiency evaluations compare verified outcomes and measured usage within each host configuration.
- Automatic freshness detection depends on the adapter's source-tracking policy. External environments and ignored files need explicit verification.
- Host discovery and invocation behavior vary; check compatibility status before relying on a specific command.

## Reference

- [SKILL.md](SKILL.md) defines the operative contract.
- [partnership.md](references/partnership.md) explains decision ownership and the question policy.
- [evidence.md](references/evidence.md) defines completion proof standards.
- [mission-state.md](references/mission-state.md) defines criterion states, milestones, budget windows, and qualified closure.
- [portfolio.md](references/portfolio.md) defines frozen child-item scope and portfolio completion.
- [Compatibility](https://github.com/dennexequiel/skills/blob/main/docs/compatibility.md) records compatibility claims, test status, and invocation syntax.
