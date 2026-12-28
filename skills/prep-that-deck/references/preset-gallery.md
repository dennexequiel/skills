# Preset Gallery

Each pair shows the opening and a working slide at the same scale. All content is fictional. Fonts, colors, icons and page size remain adjustable. See the [design choices](design-choices.md) for each direction.

These screenshots use each preset's default fonts. In the [interactive gallery](../README.md#browse-the-presets), open **Customize** and select **Fonts** to try your own pairing on the same slides.

## Clear Brief

Open rows, teal emphasis and a direct decision area. Preset: `clear-brief`. Paired with `evidence`.

![Clear Brief cover and example. Open rows, teal emphasis and a direct decision area.](../assets/previews/clear-brief.png)

## Mono Brief

Short mono headings with spacious explanatory text. Preset: `mono-brief`. Paired with `evidence`.

![Mono Brief cover and example. Short mono headings with spacious explanatory text.](../assets/previews/mono-brief.png)

## Monochrome Grid

A strict black-and-white grid with inverted panels. Preset: `monochrome-grid`. Paired with `evidence`.

![Monochrome Grid cover and example. A strict black-and-white grid with inverted panels.](../assets/previews/monochrome-grid.png)

## Orange White

An open white canvas with selective orange emphasis. Preset: `orange-white`. Paired with `evidence`.

![Orange White cover and example. An open white canvas with selective orange emphasis.](../assets/previews/orange-white.png)

## Navy Orange

Navy evidence panels, orange highlights and white reading space. Preset: `navy-orange`. Paired with `evidence`.

![Navy Orange cover and example. Navy evidence panels, orange highlights and white reading space.](../assets/previews/navy-orange.png)

## Editorial Review

Clean type, geometric color blocks and direct evidence. Preset: `editorial-review`. Paired with `evidence`.

![Editorial Review cover and example. Clean type, geometric color blocks and direct evidence.](../assets/previews/editorial-review.png)

## Blueprint

Blueprint: structured inputs and a clear approval flow. Preset: `technical-notes`. Paired with `decision`.

![Blueprint cover and example. Blueprint: structured inputs and a clear approval flow.](../assets/previews/technical-notes.png)

## Bold Story

Large type and strong color contrast for a focused argument. Preset: `bold-story`. Paired with `evidence`.

![Bold Story cover and example. Large type and strong color contrast for a focused argument.](../assets/previews/bold-story.png)

## Ledger

Ledger: mono figures and a labelled donut showing parts of a whole. Preset: `data-room`. Paired with `part-to-whole`.

![Ledger cover and example. Ledger: mono figures and a labelled donut showing parts of a whole.](../assets/previews/data-room.png)

## Clay

Clay: warm surfaces and a centered sequence of steps. Preset: `warm-workshop`. Paired with `decision`.

![Clay cover and example. Clay: warm surfaces and a centered sequence of steps.](../assets/previews/warm-workshop.png)

## Hard Reset

Hard Reset: heavy uppercase titles and acid-yellow evidence on black. Preset: `brutalist-cyberpunk`. Paired with `evidence`.

![Hard Reset cover and example. Hard Reset: heavy uppercase titles and acid-yellow evidence on black.](../assets/previews/brutalist-cyberpunk.png)

## Signal

Rounded panels and a segmented sequence in neutral gray and terracotta. Preset: `signal`. Paired with `planning`.

![Signal cover and example. Rounded panels and a segmented sequence in neutral gray and terracotta.](../assets/previews/signal.png)

## Studio

A ceramic workshop photograph beside serif titles and a hypothetical quotation. Preset: `studio`. Paired with `testimonial`.

![Studio cover and example. A ceramic workshop photograph beside serif titles and a hypothetical quotation.](../assets/previews/studio.png)

## Keynote

An evening studio and a timeline for a proposed trial. Preset: `keynote`. Paired with `timeline`.

![Keynote cover and example. An evening studio and a timeline for a proposed trial.](../assets/previews/keynote.png)

## Showcase

A photo editor and three steps from choosing an image to checking the original and the cropped copy. Preset: `showcase`. Paired with `walkthrough`.

![Showcase cover and example. A photo editor and three steps from choosing an image to checking the original and the cropped copy.](../assets/previews/showcase.png)

## Boardroom

An executive request and an itemized comparison of illustrative costs. Preset: `boardroom`. Paired with `cost-comparison`.

![Boardroom cover and example. An executive request and an itemized comparison of illustrative costs.](../assets/previews/boardroom.png)

## Field Notes

A clothbound guide opens to a trail description, measurements and a landscape illustration. Preset `field-notes` pairs the cover with `evidence`. The [interactive guide](../README.md#field-notes-preset) lets readers mark a route and return to it.

![Field Notes cover and Cedar Ridge spread with distance, ascent and walking time opposite the illustrated valley.](../assets/previews/field-notes.png)

## View Every Sample

The preview generator produces all 60 pages as a standalone HTML file. Run from the repository root and choose an unused `--output` file in a scratch directory.

```sh
node skills/prep-that-deck/scripts/preview-presets.mjs --output preset-catalogue.html
```

Select the style name above the slide to open **All styles**. Compare covers, evidence and decisions. Use the thumbnails to jump between slides or select **Details** for typography and layout guidance. Switching styles keeps the current slide type when available. A page unique to one style returns to the new cover. Arrow keys step through slides. Use **Customize** to change the palette or page format. Under **Layout**, select **Extra slide** to compare a reusable layout across styles. Print includes all chosen styles without navigation. For a single preset, add `--presets` followed by its ID. A renderer is needed to export PDF.

## Maintain The Screenshots

Render the bundled generator at its 1280 x 720 page size with print styles and device scale 1. Wait for the embedded fonts to load, then place the cover on the left and the example identified above on the right using their `data-preset` and `data-example` attributes. Capture the pair on a 2576 x 720 canvas with a 16 px gap. Inspect both pages at full size before saving the PNG.

Include the fictional sample label. Keep browser chrome, private files and client content out of public previews. The bundled fonts and icons retain their individual licenses; see the [font manifest](../assets/fonts/manifest.json) and [Phosphor attribution](../assets/icons/phosphor/README.md).
