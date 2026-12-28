# Prep That Flow Evaluations

[Routing prompts](triggers.json) cover tasks that should activate the skill, requests for narrow visual fixes, unrelated automation and ambiguous uses of "flow". [Behavior cases](evals.json) cover task design, reviews, implementation, prototypes, instructions to stop and recovery from uncertain outcomes.

## Run The Checks

From the repository root, run `bun run check` for metadata, routing coverage, prompt uniqueness, catalog consistency and repository regressions. Use `bun run smoke:claude-code` and `bun run smoke:agy` to check plugin packaging on hosts with the respective clients. These checks do not evaluate an agent's design decisions.

Run `node evals/prep-that-flow/verify-reviews.mjs` to check the recorded review artifacts against their cases and recalculate the counts. The command uses built-in Node.js modules. It verifies both instruction snapshots, the platform guide, the scored cases and the recorded proposals and scores. It checks consistency with the recorded hashes. It does not grade answers or authenticate the author. Read the [review report](results/task-reviews.md) for the scope and limitations.

## Evaluate A Task

1. For routing, give the host the prompt without a skill name. Record the selected skill or how the ambiguity was resolved. An explicit invocation cannot test automatic selection.
2. For behavior, choose a case by name. Give the acting agent only its prompt and the minimum fictional inputs. Keep expected behaviors and anti-patterns hidden. Match the project, model, permissions and available tools between the baseline and the skill run. Use independent sessions.
3. Collect the actual output. For a review, keep the design proposal. For a prototype, use the connected controls with sample data. For implementation work, capture the relevant state before and after a real interaction in a permitted test environment. Keep external operations simulated unless separately authorized.
4. Score each expectation against observable evidence. Record misses and anti-patterns independently. An unavailable device or unobservable external effect stays unverified. A proposed check is evidence of a review recommendation only.
5. Record the host, model, source snapshot and limits of the exercise. Report every trial, including failures. Keep private material out of published artifacts.

## Check The Interactive Prototype

Use the [booking case](evals.json) with two fictional workshops named Letterpress on different dates. Ask for an interactive web prototype with search and a simulated service that accepts the first reservation but drops its reply. Keep the checks below out of the agent's prompt.

1. Search by title using only the keyboard. If Enter moves focus to a match, hold it briefly. The same press must not also open the match or submit a reservation.
2. Open a result and go Back without editing. Check the query, list position and focus on the opening control. Compare a fresh link with no list history.
3. Reserve the first date. Press twice, then open the second date while confirmation is pending. Check the original request's status. Confirm that only the first date shows a reservation.
4. Reopen the list and reload. Compare the interface, saved state and simulated service records. Expect one write for the first date and none for the second. Repeat at a narrow width and with reduced motion.

A browser exercise covers the tested prototype. It cannot establish real booking behavior, native accessibility or user comprehension.

## Replay The Comparison

Use a source checkout of this revision. The [measurement record](results/task-reviews.json) contains literal edits for reconstructing the two historical inputs. The verifier checks their SHA-256 hashes before printing either one. Both commands are read-only and work offline.

```sh
node evals/prep-that-flow/verify-reviews.mjs --print-initial
node evals/prep-that-flow/verify-reviews.mjs --print-follow-up
```

For the paired comparison, use the output of `--print-initial` as the guided instructions. Provide the [platform reference](../../skills/prep-that-flow/references/platforms.md) at `references/platforms.md` relative to those instructions. Keep the experiment separate from installed skills. Use the three case names in the measurement record in order. One session answers without the skill. A separate session gets the same prompts and the skill with its platform reference available. Ask both for one independent English answer per case, no more than 110 words each, with no changes, external actions or invented measurements.

For scoring, give a separate reviewer the proposals in the recorded order for each case, without identifying the conditions. Supply the case prompt, expected behaviors and anti-patterns. Ask for a decision on each item using only the evidence in the answer. A case passes only with every expectation met and no material anti-pattern.

For the follow-up, use the output of `--print-follow-up` with the same platform reference. Repeat only the `resizable dispatch board` case in a fresh session. Score it separately. Keep the first comparison intact.
