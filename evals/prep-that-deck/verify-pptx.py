"""Exercise a fictional PPTX revision, then edit and render a disposable copy."""

import json
import subprocess
from io import BytesIO
from math import isclose
from pathlib import Path
from shutil import copyfile
from tempfile import mkdtemp

from openpyxl import load_workbook
from PIL import Image, ImageChops
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.util import Inches, Pt

PDF_CHECK = Path(__file__).resolve().parents[2] / "skills/prep-that-deck/scripts/check-pdf.mjs"
FONT = "Liberation Sans"
EMBEDDED_FONTS = ["LiberationSans", "LiberationSans-Bold"]
CANVAS = Inches(12), Inches(6.75)
RENDER_WIDTH = 1200
BAR_TOLERANCE = 0.02
DECISION = "Check demand before adding a third workshop."
QUALIFICATION = "Pilot only. Repeat visitors count at each session."
NOTES = ("Ask about the waitlist.", "Count check-ins, not unique visitors.")
SESSIONS = ("Morning", "Afternoon")
SERIES = "Check-ins"
VALUES = (12, 18)
PROBE_VALUES = (24, 18)
CHART_TITLE = "Workshop check-ins"
BAR_COLOR = RGBColor.from_string("007770")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def chart_data(values):
    series = CategoryChartData()
    series.categories = SESSIONS
    series.add_series(SERIES, values)
    return series


def make_source(path):
    deck = Presentation()
    deck.slide_width, deck.slide_height = CANVAS
    for index, (title, body) in enumerate((("Pilot decision", DECISION), (CHART_TITLE, QUALIFICATION))):
        slide = deck.slides.add_slide(deck.slide_layouts[6])
        slide.notes_slide.notes_text_frame.text = NOTES[index]
        top = 2.2 if index == 0 else 0.35
        for text, y, size in ((title, top, 38), (body, top + 0.95, 20)):
            box = slide.shapes.add_textbox(Inches(0.7), Inches(y), Inches(10.6), Inches(0.9))
            box.text = text
            font = box.text_frame.paragraphs[0].font
            font.name, font.size, font.bold = FONT, Pt(size), text == title
            font.color.rgb = RGBColor.from_string("163348")

    chart = deck.slides[1].shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(0.7), Inches(2.2), Inches(10.6), Inches(4), chart_data(VALUES)
    ).chart
    chart.font.name, chart.font.size = FONT, Pt(16)
    chart.value_axis.minimum_scale, chart.value_axis.maximum_scale = 0, 30
    chart.value_axis.has_major_gridlines = False
    chart.plots[0].has_data_labels = True
    chart.plots[0].data_labels.position = XL_LABEL_POSITION.OUTSIDE_END
    fill = chart.series[0].format.fill
    fill.solid()
    fill.fore_color.rgb = BAR_COLOR
    deck.save(path)


def inspect(path, titles, values):
    deck = Presentation(path)
    require((deck.slide_width, deck.slide_height) == CANVAS, f"{path.name}: wrong dimensions")
    require(len(deck.slides) == 2, f"{path.name}: expected two slides")
    for index, slide in enumerate(deck.slides):
        text = [shape.text for shape in slide.shapes if shape.has_text_frame]
        expected = [titles[index], (DECISION, QUALIFICATION)[index]]
        require(text == expected, f"{path.name} slide {index + 1}: wrong editable text {text}")
        require(slide.notes_slide.notes_text_frame.text == NOTES[index], f"{path.name}: notes {index + 1}")
    chart = deck.slides[1].shapes[2].chart
    labels = tuple(item.label for item in chart.plots[0].categories)
    require(labels == SESSIONS and chart.series[0].values == values, f"{path.name}: wrong chart cache")
    book = load_workbook(BytesIO(chart.part.chart_workbook.xlsx_part.blob), read_only=True)
    rows = list(book.active.values)
    book.close()
    require(rows == [(None, SERIES), *zip(SESSIONS, values)], f"{path.name}: wrong workbook {rows}")
    return deck


def render(path, titles, values):
    folder = path.parent
    pdf = path.with_suffix(".pdf")
    subprocess.run([
        "soffice", f"-env:UserInstallation={(folder / 'profile').as_uri()}",
        "--headless", "--convert-to", "pdf", "--outdir", folder, path,
    ], check=True, timeout=60)
    spec = path.with_suffix(".json")
    spec.write_text(json.dumps([
        {"text": [titles[0], DECISION], "fonts": EMBEDDED_FONTS},
        {"text": [titles[1], QUALIFICATION, *SESSIONS, *map(str, values)], "fonts": EMBEDDED_FONTS},
    ]), encoding="utf-8")
    subprocess.run(["node", PDF_CHECK, pdf, spec], check=True, timeout=30)
    subprocess.run(["pdftoppm", "-scale-to", str(RENDER_WIDTH), "-png", pdf, folder / path.stem],
                   check=True, timeout=30)
    return [Image.open(folder / f"{path.stem}-{page}.png").convert("RGB") for page in (1, 2)]


def set_heading(slide, title):
    # Assigning the whole text box would discard the source paragraph style.
    slide.shapes[0].text_frame.paragraphs[0].runs[0].text = title


def bar_areas(image):
    middle = image.width // 2
    areas = []
    for x in (0, middle):
        half = image.crop((x, 0, x + middle, image.height))
        colors = half.getcolors(half.width * half.height)
        areas.append(sum(count for count, color in colors if color == tuple(BAR_COLOR)))
    return areas


def main():
    folder = Path(mkdtemp(prefix="editable-slides-")).resolve()
    print(f"Artifacts: {folder}", flush=True)
    source, final, probe = (folder / f"{name}.pptx" for name in ("source", "final", "probe"))
    original = ("Pilot decision", CHART_TITLE)
    revised = ("Keep the pilot small", CHART_TITLE)
    trial = (revised[0], "Morning check-ins revised")

    make_source(source)
    baseline = source.read_bytes()
    deck = inspect(source, original, VALUES)
    before = render(source, original, VALUES)
    set_heading(deck.slides[0], revised[0])
    deck.save(final)
    delivered = final.read_bytes()
    inspect(final, revised, VALUES)
    after = render(final, revised, VALUES)

    copyfile(final, probe)
    deck = Presentation(probe)
    set_heading(deck.slides[1], trial[1])
    deck.slides[1].shapes[2].chart.replace_data(chart_data(PROBE_VALUES))
    deck.save(probe)
    inspect(probe, trial, PROBE_VALUES)
    edited = render(probe, trial, PROBE_VALUES)
    require(source.read_bytes() == baseline and final.read_bytes() == delivered, "Protected file changed")
    require(ImageChops.difference(before[0], after[0]).getbbox(), "Revision invisible")
    require(not ImageChops.difference(after[0], edited[0]).getbbox(), "Unedited slide changed")
    require(not ImageChops.difference(before[1], after[1]).getbbox(), "Source chart slide changed")
    require(ImageChops.difference(after[1], edited[1]).crop((0, 0, RENDER_WIDTH, 130)).getbbox(),
            "Probe title change invisible")
    preserved, changed = bar_areas(after[1]), bar_areas(edited[1])
    for i, count in enumerate(preserved):
        expected = count * PROBE_VALUES[i] / VALUES[i]
        require(count > 0 and isclose(changed[i], expected, rel_tol=BAR_TOLERANCE),
                f"Unexpected rendered bar area for {SESSIONS[i]}: {preserved} -> {changed}")
    print("Source and final intact. Notes, workbook, chart cache and six renders checked.")
    print(f"Bar areas in pixels: {preserved} -> {changed}")


if __name__ == "__main__":
    main()
