---
name: prep-that-flow
description: Design, review, prototype or improve a user task across interface states on mobile, web, desktop or tablet. Use for confusing steps, first use, frequent actions, navigation, interrupted work and recovery, including turning visual references into connected interactions. Exclude isolated styling, animation tuning, rendered videos and backend workflows without a user interface.
license: MIT
metadata:
  display-name: Prep That Flow
  summary: Design and verify how people start, repeat, interrupt and resume tasks across screens and devices.
  status: experimental
  areas: interface, interaction-design, usability
---

# Prep That Flow

Follow one recognizable item from the person's starting point to an outcome they can verify. Make the first attempt understandable, the hundredth attempt quick and an interrupted attempt safe to resume.

## Set The Scope

Read the request, project conventions, existing screens, navigation and state changes. Find the person's goal, starting context, input method and evidence of completion. Use the requested platform and deliverable.

- **Advice or review.** Stay read-only. Locate the first decision where someone has to guess, repeat work or recover their place. Explain the smallest useful change and how to check it.
- **Prototype.** Connect the relevant states with working controls and shared fictional data. Separate review shortcuts from the product controls. Label simulated operations and keep them isolated from real accounts, devices and external side effects.
- **Implementation.** Reuse the project's navigation, components, data model and safeguards. Limit changes to the requested task. A design request gives no authority to submit, overwrite, publish or transfer real data.

For a vague request such as "make it smoother", inspect where the task breaks down. A lost selection needs a different fix from a slow response or a jumpy transition. If a missing decision changes scope or risk and the available material cannot resolve it, ask one focused question. Honor a requested stopping point.

## Trace The Task

Start with the returning user. Walk the actual route, including required checks. Count decisions, repeated input and waits as well as taps or clicks. Identify what the person must recognize before acting. Two similar records often reveal more than a pristine example.

Use the relevant moments below to inspect the same flow. A simple task may need only one screen.

| Moment | What deserves attention | What can wait |
| --- | --- | --- |
| First use | One useful action, a recognizable example and a safe way to practice when mistakes matter | Optional organization and explanations that can be skipped and replayed |
| Frequent use | Identity, the value being read and the likely next action | Repeated reassurance, appearance controls and unrelated settings |
| Interruption | The selected item, saved progress and the actual status of a pending action | Details that do not change how to resume |
| Recovery | What changed, what remains intact, the consequence of continuing and a safe exit | General warnings and setup unrelated to this decision |

Give every deferred control a discoverable home. Let people start without categorizing everything. Keep common actions direct. Preserve deliberate checks when they prevent a costly mistake. For example, compare the contents and date of a saved copy before replacement, even when item counts match.

## Keep The Item Recognizable

When labels repeat, show a short, safe detail in both the list and the detail view so people can tell the items apart. Use a stable identifier to keep the same item selected as the list changes.

Read a visual reference for what draws attention, what survives at a smaller size and what disappears when work begins. Distinguish visible details from inferred motion. Carry the useful relationship into the product's own visual language.

- An illustrated pass can become a small route mark beside the same readable destination. Give it room while teaching, then give the space back to the task. Preserve a text cue for people who cannot distinguish marks or colors.
- Keep peer navigation and the next target in place. Separate opening a record from secondary actions such as starring it. Provide a visible alternative to gestures and hover.
- Keep the value, owner and timer legible during feedback. Put confirmation in a less important spot. Reserve space for predictable status changes. Use a text or accessible status announcement when a visual change alone could be missed.
- Use motion to answer a question, such as where an item went. Relate the actual start and end positions. Let repeated actions proceed immediately. Make the result clear with motion disabled and conceal sensitive values immediately on exit.

## Design The Return Path

For a consequential action, distinguish what the person requested, what changed locally and what the app can confirm. Let the available evidence determine the wording and the next action.

| Evidence | Example feedback | Safe continuation |
| --- | --- | --- |
| Saved locally and queued | Waiting to upload | Show the queue entry and available controls |
| Sent, response lost | Confirmation pending | Check status before offering a retry that could duplicate work |
| Confirmed failure | Upload failed | Preserve the draft, identify a useful correction and retry safely |
| Confirmed success | Report received | Identify the accepted item and update its other views |

Derive states from the real system. A delayed response must update the item that initiated the request, even after selection changes. If the outcome is unknowable, say what remains uncertain and how someone can check. If the product tracks a review date, update it only after an explicit review.

Specify what Back, dismissal, cancel and re-entry preserve. Separate closing a view from cancelling an operation. Retain safe context such as a query, selected item, scroll position or draft. Respect access changes, expiration and privacy rules before restoring content. Explain any unavoidable loss before the person commits.

For platform-specific decisions and checks, use the relevant section of [Platform behavior](references/platforms.md). Adapt navigation and input to the actual surface. Do not assume that resizing a window or moving between devices transfers state.

## Verify The Outcome

Use fictional records in an isolated test environment for retries, rapid activation and replacement checks. Keep external effects simulated unless the user has authorized the specific operation and destination. If you cannot isolate the action, stop before submitting and describe the unverified step.

Walk the ordinary path and interrupt the step with the greatest consequence. Return through a route the person can actually use. Try a similar-looking item, empty results, a failed action or a rapid second activation when relevant. Check visible state, stored state and external effects separately wherever observable.

When a resize or retry could duplicate work, count active editors for the selected item before and after the change. Observe save attempts and confirmed writes separately. A single updated row can hide two writes. If the relevant events are unavailable, say which check is still open.

For example, search inside a collapsed group, star one of two similar passes, open it and return. The query still identifies the right pass. Clearing it restores the original group state. The favorite points to the same record. Changing its label updates both views.

Compare the original and proposed effort when evidence permits. Explain a retained step by the mistake it prevents. Report the user-visible outcome, how it was checked and what remains simulated or unverified. A still image cannot establish focus, timing or successful completion. A browser run establishes only the behavior exercised in that browser.
