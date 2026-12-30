# Skill examples

[Install a skill](../README.md#install-a-skill), then start a new chat with your agent. Select the skill and paste the prompt into the chat. Compare the response with the sample answer below it. Each prompt works on its own.

## [Check That Work](../skills/check-that-work/README.md#use)

```text
Use check-that-work to review this handoff. Can we sign off?
Use only these notes. Give a verdict and the smallest missing check.

A draft must keep every answer after a page refresh.
I entered "Lima" in City, clicked Save and saw "Saved".
I closed the browser without reloading the page.
```

**Hold signoff.** The test confirms that the message appeared. Fill every field, save, reload and compare each answer with what you entered, including "Lima" in City.

## [Make That Tangible](../skills/make-that-tangible/README.md#use)

```text
Use make-that-tangible to compare two ways to remove a book from
a reading list. Readers worry the book will disappear from their
library. It stays there.

Compare a plain button with a bookmark that lifts off the cover.
Give me the wording for both and one question to ask readers.
```

Use **Remove from list** and "The book stays in your library" in both versions. Before anyone taps, ask "Where could you find this book afterward?" If both versions work equally well, keep the plain button. The bookmark could suggest that readers have to drag it.

## [Polish That UI](../skills/polish-that-ui/README.md#use)

```text
Use polish-that-ui to review a calendar toolbar. Advice only.
The Today button stays the same width. Its label starts 18 pixels
from the left edge at rest and 10 pixels from it when selected.
A tick appears to the right. I only have these measurements.
What should stay still, and what should I check next?
```

The label shifts **8 pixels left**. Check whether the tick takes space from the label when it appears. If it does, reserve its space in both states. Compare the label again at the same width, then try a longer translation. The measurements alone cannot tell us whether the tick overlaps the text or changes the tap target.

## [Prep That Deck](../skills/prep-that-deck/README.md#use)

```text
Use prep-that-deck to write the on-slide text for two slides.
Our product team needs to decide whether to ship draft recovery.

Six of eight participants saw "Saved". Nobody reopened a draft.
Give each slide a title and one sentence. No files or speaker notes.
```

| Slide title | Slide text |
| --- | --- |
| Six of eight people saw "Saved" | Nobody reopened a draft, so we don't know whose answers survived. |
| Check recovery before shipping | Ask participants to reopen their drafts and compare the answers with what they entered. |

## [Prep That Doc](../skills/prep-that-doc/README.md#use)

```text
Use prep-that-doc to rewrite this instruction for a new operator.
Return two numbered steps. Keep the exact button names.

"Click Publish. Check Preview for missing prices first.
If any price is missing, stop and contact the catalog owner."
```

1. Click **Preview** and check every price. If any price is missing, stop and contact the catalog owner.
2. Click **Publish** only when every item has a price.

## [Prep That Flow](../skills/prep-that-flow/README.md#use)

```text
Use prep-that-flow to review keyboard behavior in a desktop inbox.
I archive message B in a list of A, B and C. B disappears only
when the server confirms. Sometimes I start typing in Search
while I wait. Other times I stay on B's Archive button.

Where should focus go in each case? Give one regression check.
```

If the user is typing, keep the cursor and query in **Search**. If focus is still on B when it disappears, move to C's title. Test both paths with a delayed reply and confirm that only B was archived.
