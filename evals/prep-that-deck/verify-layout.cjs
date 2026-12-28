const assert = require("node:assert/strict");
const { readFileSync, mkdtempSync, writeFileSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

async function verifyPdf(page, checkSource) {
  const dir = mkdtempSync(path.join(tmpdir(), "slide-proof-"));
  const pdf = path.join(dir, "brief.pdf");
  const spec = path.join(dir, "expected.json");
  const script = path.resolve(__dirname, "../../skills/prep-that-deck/scripts/check-pdf.mjs");
  const font = readFileSync(path.resolve(__dirname, "../../skills/prep-that-deck/assets/fonts/inter-400.ttf"));
  await page.setContent(`<!doctype html><style>
    @page { size: 800px 450px; margin: 0 }
    @font-face { font-family: Proof; src: url(data:font/ttf;base64,${font.toString("base64")}) }
    @font-face { font-family: Fallback; src: url(data:font/woff2;base64,AA==) }
    body { margin: 0; font: 30px Proof, Fallback, sans-serif }
    section { height: 450px; break-after: page }
  </style>
  <section data-slide>Approved<span style="opacity:0"> only for the pilot</span>
    <div style="display:flex;gap:120px"><p style="width:270px">Revenue grew 40% in Q3</p><p>Costs fell</p></div>
    <div>Climb 340 m. Trail 6.4 km. Drop −25 ft. Change +15%.</div>
    <div>Cost 1,230 USD. Weight 3&#8239;500 g. Width 8,7 cm.</div>
    <div>Recheck 85 km, then 5 km.</div>
    <div>Day 2<br>705 miles</div>
  </section>
  <section><div style="opacity:0">Budget decision</div></section>`);
  await page.evaluate(() => document.fonts.ready);
  const layout = await page.evaluate(checkSource);
  assert.ok(layout.issues.some(issue => issue.type === "hidden-text"));
  assert.ok(!layout.issues.some(issue => issue.type === "font-not-loaded"));
  await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true });
  function check(expected, status, flags = []) {
    writeFileSync(spec, JSON.stringify(expected));
    const result = spawnSync(process.execPath, [script, ...flags, pdf, spec], { encoding: "utf8" });
    assert.equal(result.status, status, result.error?.message ?? (result.stderr || result.stdout));
    return JSON.parse(result.stdout || result.stderr);
  }
  const report = check([{ text: ["Approved", "only for the pilot"], fonts: ["Inter-Regular", "AbsentBrand"] }, {}], 1);
  assert.deepEqual(report.issues.map(issue => [issue.page, issue.type]), [
    [1, "missing-text"], [1, "missing-embedded-font"], [2, "blank-page"],
  ]);
  assert.equal(report.issues[0].phrase, "only for the pilot");
  assert.equal(report.issues[1].font, "AbsentBrand");
  const privateReport = check([{ text: ["Private draft"], fonts: ["PrivateFont"] }, {}], 1, ["--redact"]);
  assert.deepEqual(privateReport.issues, report.issues.map(({ page, type }) => ({ page, type })));
  assert.ok(!JSON.stringify(privateReport).includes("Private"));
  assert.ok(!check([{ PrivateKey: [] }], 2).error.includes("PrivateKey"));
  assert.ok(check([{}], 1).issues.some(issue => issue.type === "page-count"));
  assert.ok(check([{ typo: ["Approved"] }], 2).error);
  await page.pdf({ path: pdf, preferCSSPageSize: true, pageRanges: "1" });
  const passing = check([{ text: ["Approved", "Revenue grew 40% in Q3"], fonts: ["Inter-Regular"] }], 0);
  assert.equal(passing.ok, true);
  assert.ok(passing.unverified.includes("print-backgrounds"));
  assert.match(passing.warning, /contrast/);
  const quantities = ["340 m", "6.4 km", "−25 ft", "+15%", "1,230 USD", "3 500 g", "8,7 cm", "5 km", "705 miles", "Day 2   705 miles"];
  assert.ok(check([{ text: quantities }], 0).ok);
  const fragments = ["40 m", "4 km", "Trail 6", "25 ft", "15%", "230 USD", "Cost 1", "500 g", "7 cm"];
  const rejected = check([{ text: fragments }], 1);
  assert.deepEqual(rejected.issues, fragments.map(phrase => ({ page: 1, type: "missing-text", phrase })));
  console.log("PDF proof checks passed.");
}

async function main() {
  const [playwrightPath, browserPath, option] = process.argv.slice(2);
  if (!playwrightPath || !browserPath || (option && option !== "--pdf") || process.argv.length > 5) {
    throw new Error("Usage: node verify-layout.cjs <playwright-path> <browser-path> [--pdf]");
  }
  const { chromium } = require(path.resolve(playwrightPath));
  const check = readFileSync(path.resolve(__dirname, "../../skills/prep-that-deck/scripts/check-layout.js"), "utf8");
  const browser = await chromium.launch({ executablePath: path.resolve(browserPath), headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
    await page.emulateMedia({ media: "print" });
    await page.goto(pathToFileURL(path.resolve(__dirname, "layout-cases.html")).href);
    await page.evaluate(() => document.fonts.ready);
    const report = await page.evaluate(check);
    assert.equal(report.pages, 4);
    assert.equal(report.ok, false);
    assert.equal(report.issues.some(issue => issue.page === 1), false, "Healthy page and intentional artwork crop must pass");
    assert.ok(report.issues.some(issue => issue.type === "clipped-text" && issue.element === "clipped"));
    assert.ok(report.issues.some(issue => issue.type === "outside-page" && issue.element === "outside"));
    assert.ok(report.issues.some(issue => issue.type === "hidden-page" && issue.page === 3));
    assert.ok(report.issues.some(issue => issue.type === "hidden-page" && issue.page === 4));
    assert.ok(report.issues.some(issue => issue.type === "hidden-text" && issue.element === "qualification"));
    assert.ok(report.issues.some(issue => issue.type === "text-clip-path" && issue.element === "condition"));
    assert.ok(report.issues.some(issue => issue.type === "text-overlap" && issue.element === "second" && issue.other === "first"));
    assert.ok(report.issues.some(issue => issue.type === "text-matches-background" && issue.element === "invisible"));
    assert.ok(report.issues.some(issue => issue.type === "font-not-loaded" && issue.element === "missing-font"));
    assert.deepEqual(report.brokenImages, ["Deliberately broken image"]);
    assert.ok(report.fonts.some(font => font.family === "Unused" && font.status === "unloaded"));
    await page.evaluate(() => document.querySelectorAll("#unhealthy, #hidden, #transparent").forEach(element => element.remove()));
    assert.equal((await page.evaluate(check)).ok, true, "Healthy document must pass");
    await page.setContent("<!doctype html><p>No marked pages</p>");
    const empty = await page.evaluate(check);
    assert.equal(empty.ok, false);
    assert.ok(empty.issues.some(issue => issue.type === "no-pages"));
    console.log("Layout fixture checks passed.");
    if (option === "--pdf") await verifyPdf(page, check);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
