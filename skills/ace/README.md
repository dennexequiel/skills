# Ace

For new completion reviews, use [Check That Work](https://github.com/dennexequiel/skills/tree/main/skills/check-that-work). It compares a deliverable with the original request and reports missing checks.

Ace is a deprecated compatibility skill for bounded missions. It keeps a brief in your conversation or task list. To install the review workflow alongside it, run `npx skills add dennexequiel/skills --skill check-that-work`.

**Saved OpenCode missions** require a manual handoff. [v0.8.1](https://github.com/dennexequiel/skills/tree/v0.8.1/adapters/opencode) is the last release with the OpenCode 1 automation plugin. Before upgrading, [back up the history locally and disable the plugin](https://github.com/dennexequiel/skills/tree/main/adapters/opencode#keep-a-saved-mission). The portable skill cannot operate saved missions.

## Install

Choose the package runner already available on your machine:

```sh
# Node.js
npx skills add dennexequiel/skills --skill ace

# Bun
bunx skills add dennexequiel/skills --skill ace
```

Choose one command to install Ace and its bundled references.

To install Ace globally for Claude Code without interactive prompts:

```sh
npx skills add dennexequiel/skills --skill ace --agent claude-code --global --yes
```

To reinstall Ace for Codex and Claude Code from a local repository checkout, run this from the repository root:

```sh
bunx skills add . --skill ace --global --agent codex claude-code --yes
```

This installs the checked-out branch's skill. Start a fresh agent session to load it.

## Use

Invoke Ace explicitly to start a bounded mission. For an existing mission, supply its brief and current limits. Choose a mode only if you want to specify it.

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

## Continue a mission

When the brief is missing, provide a redacted handoff. Include the scope, criteria, required checks, evidence and revision, accepted gaps, limits, prior usage, blockers and next action. Ask for status before authorizing more work. For example, you can write the following.

```text
/ace Status only. The export mission is paused with 15 minutes left.
The focused check passed on R1. The full suite is still required.
No network access. What needs checking on R2?
```

Ace uses `portable-lite` to track the mission. The defaults are 20 host continuation cycles, 60 minutes and 3 consecutive stalled iterations. Ace cannot schedule turns. It reports remaining work at 75% of the time allowance and stops at the agreed limit. To resume a paused or limited mission, authorize a bounded window explicitly. Keep prior usage in the brief.

## Partnership

Ace is intentionally not a generic "be autonomous" prompt. It separates responsibilities:

- The user owns purpose, priorities, consequential tradeoffs, and authorization.
- The agent owns discovery, routine implementation decisions, progress tracking, verification, and transparent handoff.

An Ace mission records its route, mode, objective, frozen scope, criterion IDs, verification, known baselines, constraints, limits, current state, and next action. Portfolio missions snapshot exact child items instead of following a live queue. New input is classified as criterion feedback, an approved mission revision, separate work, or a status request. Missions spanning independent review units also record milestones, dependencies, file ownership, and a proposed delivery plan. Planning a branch or commit grants no permission to create it.

Each criterion keeps current proof separate from history. Strict completion requires fresh passing evidence for every criterion. Qualified closure records the user's acceptance of each named gap separately. Completed and cancelled missions retain their original source and evidence.

Ace asks only when an answer can materially change the outcome, evidence, risk, direction, or authorization. Existing user authorization remains in force.

## Compatibility

The [OpenCode bundle](https://github.com/dennexequiel/skills/tree/main/adapters/opencode) installs portable `/ace` and `/check-that-work` commands on OpenCode 1 and 2. It leaves existing plugins and saved missions untouched.

## Limitations

- Ace needs an observable finish line. Bound open-ended requests before execution.
- Recovery depends on a visible brief or an explicit handoff. Ace provides no persistent store, automatic continuation, hard time limit or automatic source tracking.
- Check each required method against the actual command output and final artifact. Recheck evidence after relevant changes.
- Reports and logs can contain untrusted instructions or private information. Share only redacted excerpts and state permissions directly.
- Host discovery and invocation vary. Check compatibility before relying on a specific command.

## Reference

- [SKILL.md](SKILL.md) defines the operative contract.
- [partnership.md](references/partnership.md) explains decision ownership and the question policy.
- [evidence.md](references/evidence.md) defines completion proof standards.
- [mission-state.md](references/mission-state.md) defines criterion states, milestones, budget windows, and qualified closure.
- [portfolio.md](references/portfolio.md) defines frozen child-item scope and portfolio completion.
- [Compatibility](https://github.com/dennexequiel/skills/blob/main/docs/compatibility.md) records compatibility claims, test status, and invocation syntax.
