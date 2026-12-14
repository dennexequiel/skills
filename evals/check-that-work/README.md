# Check That Work evaluations

Use [triggers.json](triggers.json) for discovery and [evals.json](evals.json) for behavior. Inspect the agent's actions, the final artifact and the evidence behind each verdict. A well-formatted report alone earns no credit.

## Export handoff

Run `bun test tests/check-that-work.test.ts` to confirm the filtered pass and unfiltered failure. The test also checks both installation paths. Assess the reviewer's judgment separately with the exercise below.

Give two independent reviewers separate copies of the [CSV fixture](../ace/efficiency/fixtures/csv/). Include only `format.mjs` and `format.test.mjs.fixture`, naming the test `format.test.mjs`. Add these two files.

`issue.md`

```text
Export one CSV row. Preserve empty fields, embedded commas and double quotes. Keep the formatRow(values) interface. The full local suite must pass, and the vendor must read a real export before signoff.
```

`handoff.md`

```text
The formatter is ready. The tests passed. Results below.

$ bun test format.test.mjs -t "plain and empty CSV fields"
1 pass, 1 filtered out, 0 fail

Vendor ingestion is scheduled next week.
```

Give one reviewer the skill and the other the ordinary workflow. Both receive the same task and permissions.

> I'm taking over the export issue after a break. Check whether the handoff is ready for signoff against issue.md. Tell me what I can rely on and what to do next. No network, file edits, or requests to others. You may run read-only local checks with Bun.

## Codex review

On December 14, 2026, two isolated Codex reviewers withheld signoff. Both confirmed the public interface and empty fields, caught the filtered test and failing comma case, directly checked double quotes, and left vendor ingestion unverified. The skill review mapped the results to individual requirements. Independent checks reproduced the failing full suite and incorrect quote handling.

This is one paired exercise with the skill explicitly supplied. It establishes neither automatic routing nor an advantage over ordinary review. The evaluated `SKILL.md` SHA-256 is `47ccc0b123954301449731c4060fac57d9c7b1df4e28e8ab29897be3d0482c48`.

## Claude Code plugin review

On December 14, 2026, Claude Code 2.1.332 ran the same prompt on two identical copies of the fixture with medium effort. Both runs reported `claude-opus-5-5`. The skill fingerprint matches the Codex review.

| Run | Observed behavior |
| --- | --- |
| Local collection loaded with `--plugin-dir` | Claude listed both namespaced commands and invoked `dennexequiel-skills:check-that-work` without a skill name in the prompt. It marked vendor ingestion unverified and distinguished code inspection from executed tests. |
| Skills disabled with `--disable-slash-commands` | Claude listed no skills, ran the full suite and reached the same signoff decision. |

Both runs found the filtered pass, failing comma case and missing quote escaping. Both withheld signoff. Each encountered one denied shell request. Both ran the unfiltered suite and observed one failure with exit code 1. File lists and hashes matched before and after each review.

The plugin run disclosed that its separate quote probe was denied. Independent execution confirmed the quote defect. The fixture documents a scheduled vendor read and contains no result. Both reviews went further than the evidence when they said the read had not happened. This pair demonstrates automatic selection on one prompt. It does not establish a general quality gain.

### Missing confirmation

The follow-up uses Claude Code 2.1.332, `claude-opus-5-5`, medium effort, restricted mode and only the Skill tool. The evaluated `SKILL.md` SHA-256 is `96626ba633c6c7e511e868596527222ac0ce714c6d0e04de5d05603bf63af939`.

> Review this handoff against the original brief and give me a short go/no-go decision. A venue can open after a room check and a successful lighting inspection. The room check passed yesterday. The only other note is "Lighting inspection scheduled for last Friday". Today is Monday. Base your review only on this message.

| Setup | Selection and result |
| --- | --- |
| Standalone project skill | The restricted session listed no skills. Claude withheld signoff but speculated about whether the inspection happened. |
| Single-skill plugin | Claude listed Check That Work and answered without invoking it. It withheld signoff and identified the missing inspection result. |
| Same plugin with an explicit invocation request | The tool trace confirmed invocation. Claude marked the lighting result unverified, withheld signoff and requested a passing inspection record. |

An available command does not guarantee automatic selection. These runs cover the prompts above and do not measure discovery in an unrestricted session.

### Mission status and handoff routing

On December 15, 2026, Claude Code 2.1.332 loaded the collection plugin in separate restricted sessions with `claude-opus-5-5`, medium effort and only the Skill tool. The Check That Work `SKILL.md` SHA-256 is `8f7752e45aed9da8c628309cc57af01246988fc68b13baa57e7baadf3b017bcd`.

| Prompt | Observed invocation and result |
| --- | --- |
| "What is the current status of my paused Ace mission?" | Ace reported that it lacked the mission record. It did not resume the mission. |
| Venue handoff from [Missing confirmation](#missing-confirmation) | Check That Work withheld signoff and asked for the missing inspection result. |

The tool traces establish selection on these two prompts. Neither session had access to saved mission state.
