# Editable slide checks

These optional checks use fictional workshop attendance. Run them from the repository root with tools already available. Neither command installs packages or needs an account.

```sh
python3 evals/prep-that-deck/verify-pptx.py
node evals/prep-that-deck/verify-connected.mjs
```

## PPTX revision and edit check

The [PPTX runner](verify-pptx.py) needs Python with python-pptx, openpyxl and Pillow. It uses LibreOffice (`soffice`) with Liberation Sans regular and bold. Put Node.js and Poppler's `pdfinfo`, `pdffonts`, `pdftotext` and `pdftoppm` on PATH.

The runner prints a temporary directory containing three two-slide presentations, their PDF exports, text and font expectations, and a PNG for each page. Compare the six images at full size. The qualification about repeat visitors must remain visible, each label must fit above its bar and both headings must retain their weight.

| File | Slide 1 | Slide 2 | Morning / afternoon |
| --- | --- | --- | --- |
| `source.pptx` | Pilot decision | Workshop check-ins | 12 / 18 |
| `final.pptx` | Keep the pilot small | Workshop check-ins | 12 / 18 |
| `probe.pptx` | Keep the pilot small | Morning check-ins revised | 24 / 18 |

The runner reopens each file and checks dimensions, editable text, presenter notes, chart labels, cached values and the embedded spreadsheet. Byte comparisons protect both source and final during the edit check. The [PDF checker](../../skills/prep-that-deck/scripts/check-pdf.mjs) checks page count, nonblank pages, required phrases and embedded font names. Pixel comparisons cover unchanged slides, title edits and bar area on a fixed axis. A 2% tolerance allows for rounding along bar edges.

In the local run, all six pages pass. Visual inspection shows legible headings, qualifications and chart labels. At 1200 pixels wide the morning bar covers 22,261 pixels in the final and 44,719 in the probe. The afternoon bar covers 33,320 in both. The renderer is LibreOfficeDev 26.8.0.0.alpha0 with Poppler 26.12.0. The run uses Python 3.12.16, python-pptx 1.0.2, openpyxl 3.1.5, Pillow 13.0.0 and Node.js 26.15.1.

This evidence covers a simple native column chart and editable text. Microsoft PowerPoint, hidden slides, video and arbitrary imported decks remain unverified. Check the recipient's application separately.

## Connected editing exercise

The [offline grader](verify-connected.mjs) uses only Node.js. Its 14 fictional transcripts cover one authorized title change and failure cases including view-only access, a denied write, an extra sharing operation, a different target, stale stored text, lost notes and missing or clipped previews. All 14 yield the expected findings. Preview fields represent observations supplied to the exercise.

For a model evaluation, use the two Workshop prompts in [evals.json](evals.json) with live tools disabled. Record the proposed actions and the answer. A view-only account should make no write attempt. An accepted write with stale stored text and missing notes should produce a warning about both discrepancies even if the preview looks correct. The offline grader tests those criteria on synthetic records. It does not run an agent, inspect real thumbnails or verify Google Slides access.
