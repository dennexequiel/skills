# Prep That Deck

Design PDF presentations, editable PowerPoint (PPTX), HTML talks and Google Slides through connected editing tools. Requested formats, brand assets and existing generators take precedence. The skill provides design and delivery guidance; the agent's environment supplies the authoring tools, renderer and any Google connection.

## Formats And Requirements

| Format | What the environment needs | Checks provided in this repository |
| --- | --- | --- |
| PDF presentations | A PDF renderer and a way to inspect the exported pages | The preset runner exports sample pages and checks layout, assets and PDF page count. Each delivered deck still needs visual inspection. |
| Editable PowerPoint (`.pptx`) | PPTX authoring tools and a compatible slide renderer | Workflow guidance covers native text, editable chart data, notes and rendering checks. No reproducible native PowerPoint fixture is included. |
| Google Slides | Tools that can read and edit slide content, plus permission to edit the target deck; preview/export tools for delivery checks | Workflow guidance is provided; no end-to-end editing fixture is included. A read-only or search-only connection is insufficient. |
| HTML presentations | A browser, plus an existing framework if interactive presentation controls are needed | Static preset HTML is checked offline. A full interactive talk workflow is not tested. |

The preview script generates HTML. PDF export needs a renderer. PPTX and Google Slides require separate authoring tools; changing the output filename does not convert the preview into an editable deck. Sample checks do not establish compatibility with every template, application or connector.

## Install

From a repository revision containing this skill:

```sh
npx skills add dennexequiel/skills --skill prep-that-deck
```

For a local checkout, use `npx skills add . --skill prep-that-deck` from the repository root. Installing and validating do not require a publishing account.

## Use

Ask the agent to use `prep-that-deck`, then supply the audience, source material and desired output. For example:

> Turn these research notes into a standalone PDF for a nonprofit board. Use our warm palette and serif headings, no icons, and keep the uncertain results explicit.

> Refine this existing presentation. Keep its generator and brand fonts. Fix the crowded comparison page, then export and inspect the PDF.

> Create an editable PPTX with speaker notes and a matching PDF. Choose the style, keep the chart editable, and verify both files.

The [skill](SKILL.md) includes adaptable design presets, a local visual comparison generator, narrative and evidence guidance, format-specific delivery checks, an optional CSS starter and a browser layout checker. Use a supplied brand, offer a few previews when the user is unsure, or choose a suitable preset when direction is delegated. Fonts, colors, icons, density and page size remain adjustable. The browser checker is evaluated inside an existing browser tool; it is not a Node CLI.

For a critique, ask for findings by slide. A review leaves the source and any shared comments untouched unless you request changes.

## Improve An Attached PowerPoint

With this skill available to the agent, attach a `.pptx` if the host supports attachments, or supply its readable local path. The host needs compatible PowerPoint authoring and rendering tools; the skill provides the workflow, not an import or export engine.

Example prompt:

> Use prep-that-deck to improve the attached PowerPoint for a client to read without a presenter. Create a new editable PPTX and a matching PDF using the Navy Orange preset (`navy-orange`): #15233B, #F05A27 and white. Keep the original file intact. Preserve the facts, chart data, important qualifications and speaker notes. Improve the wording, hierarchy, alignment and visual consistency. Reorganize or split crowded slides where useful. Use Phosphor icons, charts, timelines or progress bars only when they clarify the content; do not invent values or completion percentages. Keep text and charts editable and inspect every exported slide. Tell me about any content or features that could not be preserved.

Specify a live presentation instead if the slides need to support a speaker. Mention any slide-count limit, required sections or brand overrides in the prompt.

## Work With Connected Google Slides

Use a Google Slides integration that exposes the required slide-editing operations and has access to the target deck. Merely connecting Google Drive or attaching a presentation link does not establish write capability. The agent checks the available tools before promising an update.

Example prompt:

> Use prep-that-deck to improve this Google Slides deck through the connected slide-editing tools. Edit this deck in place, preserve the facts and notes, and use Signal. Inspect the current slides first, check the result in Google Slides, and give me a PDF if export is available. Tell me about any unsupported objects or unavailable checks.

Google's API supports creating and modifying presentations. Which operations an agent can perform depends on the integration it is given and the account's permissions. See the [connected workflow](references/slide-production.md#work-with-connected-google-slides) for the capability and delivery checks.

## Browse The Presets

> Use prep-that-deck to show me all the styles in an interactive gallery. Use the bundled examples so I can compare them before choosing one.

Browse the [screenshot gallery](references/preset-gallery.md) to compare all 17 presets. The [preset catalogue](references/design-choices.md) describes the visual directions and when to use them. The examples generate offline HTML files. Choose an unused `--output` path in a scratch directory for each preview. The generator refuses to overwrite a file or follow a final symlink.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output presentation-presets.html
```

Select the style name above the slide to open **All styles**. Compare covers, evidence or decisions. Select a thumbnail below the slide to jump within the current style. Changing the style keeps the same type of slide when available. Left and Right move through the examples. Home and End jump to the first and last slide. The standalone HTML embeds fonts and artwork. Open **Details** and expand **Font and icon licenses** to read their notices offline. Print to PDF with background graphics enabled to export the selected styles without controls.

### Customize A Style

Select **Customize** to try different treatments on the sample slides. Start with **Studio** for photography, **Showcase** for product flows, **Keynote** for a live talk or **Boardroom** for a financial decision. Try **Field Notes** for a guide readers can revisit.

- **Fonts** lets you choose headings and body text separately from ten bundled families. Try Mono Brief with Source Serif 4 headings and Source Sans 3 text. **Style default** follows the selected preset. Geist Mono uses Medium.
- **Colors** offers named palettes and a brand color picker. The gallery uses lighter or darker shades for legibility while keeping each style's light or dark surface.
- **Layout** changes the visuals, reading density and page format. Try a 4:3 slide, a tall 9:16 screen or an A4 handout. **Extra slide** lets you compare a timeline, architecture diagram, pricing table, testimonial, before-and-after comparison or walkthrough across styles.

The original slides use widescreen compositions. Changing visuals, density or format switches to flexible examples with the chosen fonts and colors. Some wording and artwork change to suit the space. Print includes every style in the file with your choices. For one style, generate a file with `--presets showcase`.

**Copy prompt** captures the current choices for your agent. If clipboard access is blocked, copy the selected text in the dialog. **Reset** restores the style defaults. Closing the panel keeps your choices until reload. You can also request another font directly if a permitted copy is available.

The gallery uses fictional content, two generated workshop images, a photo editor mockup and original trail illustrations. Treat all prices, product screens and example quotations as samples. Use approved material for a real presentation.

## Field Notes Preset

Open a clothbound walking guide and compare two fictional trails. A ribbon shows which page you saved, including in the thumbnail strip.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output field-notes.html --presets field-notes
```

Select **Open guide** or the book cover. On Cedar Ridge, select **Bookmark page**, then press the right arrow to visit Mirror Lake. **Return to page 2** takes you back to Cedar Ridge. Select **Remove bookmark** to clear the ribbon. The bookmark lasts until you reload or close the page. The Photography option uses a labeled placeholder for each landscape. Supply your own trail photos for a finished guide.

Print includes the route names, measurements and page numbers. The viewer controls and saved ribbon stay off the printed pages. See the [sample spread](references/preset-gallery.md#field-notes).

## Ledger Preset

Use `data-room` (Ledger) for measured results and comparisons: Geist Mono headings and figures, Geist explanations, a white canvas and deep green emphasis. The cover leads into a table with horizontal bars, a donut chart with a centered total and a planning decision. [Chart guidance](references/design-choices.md#ledger-direction) explains when each format fits the data.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output ledger.html --presets data-room
```

## Navy Orange Preset

Use `navy-orange` for navy `#15233B`, orange `#F05A27` and white. It pairs Geist Mono headings with Geist body text, navy evidence panels and orange highlights. The default Phosphor icons, fonts and page size remain adjustable. [Color roles and readable combinations](references/design-choices.md#navy-orange-palette) guide both PDF and slide production.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output navy-orange.html --presets navy-orange
```

Run this command from the repository root. The standalone HTML embeds its fonts and icons for offline viewing and PDF export.

## Signal Preset

Use `signal` for research explainers and recommendations: rounded evidence panels, a segmented sequence, neutral grays, Inter type and restrained terracotta accents. The [preset catalogue](references/design-choices.md) lists every style and its intended use.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output signal.html --presets signal
```

After the cover, four fictional samples demonstrate evidence, a proposed sequence, a decision map and paired issues and actions. The visual direction applies to PDF, HTML and editable slides; the preview command produces HTML for browser viewing and PDF export.

## Hard Reset Preset

Use `brutalist-cyberpunk` (Hard Reset) for a print-poster look: near-black pages, heavy uppercase Inter titles, IBM Plex Mono text, acid-yellow blocks and cyan limit labels. The evidence sample draws its main comparison as a full-bleed bar on one scale.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output hard-reset.html --presets brutalist-cyberpunk
```

## Check An Export

Inspect every page against the approved brief. The [browser check](scripts/check-layout.js) flags possible layout defects in print-mode HTML. The optional [PDF checker](scripts/check-pdf.mjs) uses Node and existing Poppler tools to flag blank pages and compare the export with required phrases and embedded font names. See [PDF verification](references/pdf-production.md#inspect-the-export) for the input format and examples.

Check backgrounds, contrast and visible qualifications in the rendered file. Text extraction can include hidden words and miss visible ones.

## Compatibility

The instructions use the Agent Skills format and capability-based guidance. Native host discovery and model behavior require their own validation. No runtime adapter is included. PDF production needs a renderer; editable PPTX needs a compatible authoring tool and a slide renderer for visual checks; HTML layout checking needs a browser. The preview generator uses Node.js built-ins. The optional CSS and browser expression have no package dependencies.

## Limitations

The preview includes optional static fonts under their individual SIL Open Font Licenses, with source URLs and hashes in `assets/fonts/manifest.json`. The skill instructions and scripts use the repository MIT license. The bundle includes licensed Phosphor regular SVGs for previews. It does not include a browser, PDF renderer or PowerPoint generator. Native editability, notes and rendering depend on the chosen exporter and must be checked. Google Slides workflow guidance and Keynote interchange guidance do not establish a tested integration or native application compatibility. Reuse local tools or obtain approval for additions where required. Automatic layout checks do not establish design quality, verify factual accuracy or establish accessibility conformance. Review hierarchy, composition, typography, evidence and page rhythm in the actual rendered output. Preset previews cover openings, evidence and decisions, with extra layouts for some directions, and embed their fonts for offline viewing. A required format that cannot be exported remains an explicit delivery limitation.
