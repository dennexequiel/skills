# PDF Production

## Choose The Smallest Working Pipeline

Inspect the existing source, builder, fonts, image assets and available rendering tools first. Reuse them when they fit. A simple static PDF does not need a JavaScript framework, animation library or slide-hosting service. An editable PowerPoint request needs a compatible authoring path; HTML exported to PDF does not fulfill that requirement.

Keep file paths configurable and resolve assets relative to the source or installed skill. Do not copy machine-specific cache paths from examples into a reusable build. Scripts, fonts and images must be licensed for the intended use. Reuse available dependencies; request approval for additions when project instructions require it.

## HTML To PDF

For a new deck, the optional starter CSS uses `[data-slide]` for page containers, CSS variables for the visual system and `@page` for print size. Copy it into the document workspace and adapt it there. Treat canvas width/height and `@page size` as one choice; update both if the format changes. Existing documents can keep their own markup and generator.

Use semantic headings, lists, tables, figures and labels. Keep meaningful content in the DOM as selectable text. Mark decorative SVG icons appropriately and give meaningful images useful descriptions. Tagged PDF output is helpful when available, but tagging alone does not establish correct reading order or accessibility conformance.

Before exporting:

1. Enter print media so the inspection uses the actual print rules. Set an appropriate viewport and a timeout for asset loading.
2. Load the selected font faces and await `document.fonts.ready`. Confirm requested families and weights are present; the Font Loading API can report success while fallback fonts render missing faces or glyphs.
3. Await image decoding. Surface broken assets rather than silently exporting their placeholders.
4. Reveal all pages and final content. Disable transitions and animations, hidden slides, delayed reveals and interaction-only controls. Avoid printing a screen-scaled slide or only the current slide.
5. Run the optional layout check, fix findings and inspect the layout. Export with the chosen CSS page size, backgrounds enabled when needed, and automatic browser headers/footers disabled unless requested.

The bundled `scripts/check-layout.js` is a browser expression, not a Node CLI. Read its text from the installed skill and evaluate it in the inspected page through the available browser tool. For example, with an existing Playwright page:

```js
// page is already navigated, using print media, with local assets loaded.
const checkSource = await readFile(layoutCheckPath, "utf8");
const report = await page.evaluate(checkSource);
```

It inspects `[data-slide]` elements without changing them. A cropping wrapper may carry `data-intentional-crop` to exempt overflowing images or SVG art inside that wrapper. Text inside a crop remains subject to checks. Do not mark a whole page as a crop or use the marker to silence unexplained overflow.

Use `data-screen-only` on controls or content intentionally excluded from print. Verify that the print stylesheet actually hides them. The check flags hidden slides and text, substantial overlap between text ranges, clipping risks, overflow, broken print images and unresolved primary fonts. Unused font declarations remain in the font inventory. Inspect overlap and clip paths at full size before making edits. Font loading alone cannot identify a substituted typeface.

The checker can flag text matching a solid background. Positioned labels, graphics and print settings can change the effective background. Inspect the exported page for low contrast, especially light text on a dark panel. Enable background graphics when the design relies on them.

## Inspect The Export

The optional [PDF checker](../scripts/check-pdf.mjs) runs locally with Node and existing Poppler tools. Supply one object per expected page in reading order. Use the brief or approved source for required phrases and the expected PostScript names for fonts. Leave a page as `{}` when it has no text or font requirements.

```json
[
  { "text": ["Approved", "Only for the pilot"], "fonts": ["Inter-Regular"] },
  { "text": ["Review after 30 days"] }
]
```

```sh
node scripts/check-pdf.mjs brief.pdf expectations.json
```

Use `node scripts/check-pdf.mjs --redact brief.pdf expectations.json` to report issue types and page numbers without missing phrases or font names. A standard report can contain source text. Keep the PDF, expectations and full results private.

Run from the installed skill directory or resolve the script path there. The checker uses `pdfinfo` and `pdftoppm` for page count and a small rendering of each page. A uniform image flags a possible blank page. Without the expectations file, only these checks run. With it, the array length sets the expected page count. The checker matches phrases in `pdftotext` output after normalizing whitespace and checks `pdffonts` for exact embedded names without the subset prefix. The per-page counts show which checks ran.

Include signs, units and qualifiers in each expected quantity. The checker rejects phrases that start or end inside a number. For example, "40 m" cannot match "340 m" and "4 km" cannot match "6.4 km". Check the value against its row and column visually. The same number can occur elsewhere on the page.

Exit 0 means the selected checks pass, 1 reports findings, and 2 indicates invalid input or an unavailable check. Read the JSON report. When tools are unavailable, use the viewer or renderer you have and name the unverified checks. A font listed on a page can still be missing from a specific heading. Text extraction can miss outlined type or include words covered by another object. Confirm the actual visible claim and its qualifications.

Use available PDF tools to check page count and dimensions, extract text and render pages to images. For example, if Poppler is installed:

```sh
pdfinfo output.pdf
pdffonts output.pdf
pdftotext -layout output.pdf output-text.txt
pdftoppm -scale-to 1400 -png output.pdf preview
```

A contact sheet helps find inconsistent margins, density, palette and rhythm. Read all pages; inspect dense tables, metadata blocks, bullets, long titles, diagrams and evidence crops at full size. Open the PDF itself when possible to judge its intended reading scale and text selection. Confirm no unexpected blank or duplicate pages, clipped content, fallback glyphs, missing assets or print-only artifacts.

A browser preview can show correct fonts while the PDF contains damaged glyphs. If titles overlap or characters disappear only in the PDF, inspect the embedded font report and the rasterized pages. Try licensed static instances of the same family when a variable-font export is implicated. Do not replace the user's chosen family or claim that every variable font is unsafe. Recheck all pages after changing the font files.

After a source edit, rebuild the output before inspecting or delivering it. After a shared font or layout change, recheck every affected page. Keep original evidence images intact and create any labeled crops in the presentation layer or a separate derivative. Use a consistent page sequence when refreshing previews.

## Completion Evidence

For a complete PDF delivery, retain the editable source, required local assets, a reproducible export command or instructions, and a concise record of what was verified. A recorded page count and clean layout check support the claim that the file rendered; visual inspection supports readability. Neither proves business results or comprehensive accessibility.

If the environment cannot export, deliver the source with the specific missing capability. If it can export but cannot inspect the PDF, identify that limit. Do not install a new tool, upload the document to an external service or claim a successful check just to avoid reporting a limit.
