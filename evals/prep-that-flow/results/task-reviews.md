# Task Review Comparison

On December 14, 2026, two independent Codex sessions using GPT-6 each answered the same three fictional review requests. One received only the prompts. The other also had Prep That Flow and its platform reference. A third session scored the proposals against the case criteria without knowing which session produced each answer.

| Case | Baseline | With skill | Evidence |
| --- | --- | --- | --- |
| Pending dispatch on return | 3 of 4 | 4 of 4 | The baseline assumed the server would recognize duplicate submissions. The guided proposal kept the original stop pending and offered a check with dispatch. |
| Resizable dispatch board | 3 of 4 | 3 of 4 | Both preserved the draft. Neither verified how many editors or saves the resize produced. Seeing one updated job cannot establish a single write. |
| Private search and direct entry | 4 of 4 | 4 of 4 | Both kept search terms out of the URL and described keyboard focus after a case left the queue. |

No listed anti-pattern was observed in these six proposals. Two baseline answers and one guided answer missed a criterion. The numbers count individual expectations. They do not measure task speed, model reliability or user satisfaction.

## Follow-Up

The follow-up instruction asks the reviewer to count active editors, save attempts and confirmed writes separately. A fresh session answered only the tablet case. The proposal explicitly checks one active editor, no save during resize and one attempt and confirmed write after Save. It meets four of four expectations on inspection. This targeted check is separate from the blinded comparison.

## Scope And Reproduction

The [measurement record](task-reviews.json) contains the reviewed proposals, presentation order, one-based indices of missed expectations and observed anti-patterns, and SHA-256 fingerprints of the supplied instructions. The record includes the exact edits needed to recover the paired and follow-up instructions from this revision. The follow-up applies only to the resizable dispatch board. Both runs use the same platform reference.

Follow the [evaluation instructions](../README.md#replay-the-comparison) with the linked [case definitions](../evals.json). Only three review cases were exercised. This sample includes no implementation runs, native device tests, automatic routing trials or real network requests. A single pair of sessions cannot establish a general improvement.
