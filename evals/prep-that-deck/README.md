# Prep That Deck Evaluations

`evals.json` contains portable agent scenarios with expected behavior and anti-patterns. `triggers.json` covers presentation requests, unrelated PDF operations and ambiguous document-polish requests. Repository checks validate their structure and prompt uniqueness; they do not run the scenarios or establish model success.

Judge the produced files and observable actions: preserved facts and notes, requested formats, user preferences, readable layouts, editing permissions and accurate delivery claims. The cases include existing PowerPoint decks, connected Google Slides, unavailable tools, dense-page repair, charts and progress indicators.

## Run The Checks

Run commands from the repository root. `bun run check` runs the repository checks, including evaluation schemas. The browser checks below also require existing Node.js, Playwright and a Chromium-compatible browser. The preset check needs Poppler's `pdfinfo` on PATH. These commands do not install dependencies.

```sh
bun run check
node scripts/check-deck-preview.mjs
node evals/prep-that-deck/verify-connected.mjs
node evals/prep-that-deck/verify-layout.cjs "$PLAYWRIGHT_PATH" "$BROWSER_PATH"
node evals/prep-that-deck/verify-layout.cjs "$PLAYWRIGHT_PATH" "$BROWSER_PATH" --pdf
node evals/prep-that-deck/verify-presets.cjs "$PLAYWRIGHT_PATH" "$BROWSER_PATH"
```

CI uses `google-chrome` on PATH for the print CSS check. Set `CHROME_BIN` for another Chrome executable. The [editable slide checks](delivery-checks.md) include the optional `python3 evals/prep-that-deck/verify-pptx.py` command and its local prerequisites.

Set `PLAYWRIGHT_PATH` to the installed Playwright package directory and `BROWSER_PATH` to the browser executable.

The optional `--pdf` run exports local examples and exercises the bundled PDF checker. It needs existing `pdfinfo`, `pdftoppm`, `pdftotext` and `pdffonts` executables on PATH.

| Check | What it verifies |
| --- | --- |
| [Layout fixtures](layout-cases.html) and [runner](verify-layout.cjs) | Intentional image crops, unused fonts and screen-only controls pass. Hidden pages and qualifications, overlapping text, clipping, out-of-page labels, broken images and missing page markers trigger findings. |
| [PDF checker](../../skills/prep-that-deck/scripts/check-pdf.mjs) | The exported examples cover a blank page, a missing condition, required fonts, page count, invalid expectations and a passing control. |
| [Preset runner](verify-presets.cjs) | The bundled samples render offline with their declared fonts and Phosphor icons. Declared text color pairs meet 4.5:1 contrast, pages fit the checked print layout, PDF page counts match, the [diagram checks](check-diagrams.js) verify arrows, stage labels and milestones, embedded licenses match their source files, and invalid selections or existing output paths fail. The viewer checks cover slide comparison, independent font choices, reset, keyboard navigation, small screens, dialogs and reduced motion. The runner checks every bundled heading and body pairing in print layout and simulates clipboard access and denial. It exercises each extra layout, palette selection, a custom color, all four canvases and a combined prompt. It checks the default PDF page count. Custom layouts have representative coverage, not an exhaustive matrix of overrides. |

The preset runner generates HTML and PDF files in a temporary directory and prints its location. Readers can reproduce the samples from the shipped generator, preset definitions and assets; no private artifacts are needed. See the [release candidate results](results/preview-1.0.0-rc.1.md) and the [earlier sample measurements](results/automated-checks.md) for the scope of each run.

## Evidence Boundaries

The browser checks cover the supplied HTML and PDF samples. They do not run a model, establish design quality or factual accuracy, or certify accessibility. The editable fixture exercises LibreOffice and file contents. Connected scenarios use local transcripts. Neither check establishes native PowerPoint compatibility or live Google Slides delivery. Check their required authoring tools, editing capabilities and actual output separately.

For a behavioral evaluation, record the prompt, skill snapshot, resulting files, observed actions and grading criteria. Include reproducible source or reviewable artifacts with the result. Retain failures and unavailable checks. A successful export or an agent's promise to inspect does not establish a completed review.
