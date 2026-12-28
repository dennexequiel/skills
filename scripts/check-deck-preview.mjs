import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const scripts = fileURLToPath(new URL("../skills/prep-that-deck/scripts/", import.meta.url))
const dir = mkdtempSync(join(tmpdir(), "deck-preview-"))
try {
  const file = join(dir, "preview.html")
  const generated = JSON.parse(execFileSync(process.execPath, [
    join(scripts, "preview-presets.mjs"), "--output", file,
  ], { encoding: "utf8" }))
  const layout = readFileSync(join(scripts, "check-layout.js"), "utf8")
  const diagrams = readFileSync(new URL("../evals/prep-that-deck/check-diagrams.js", import.meta.url), "utf8")
  const probe = `
    window.addEventListener("load", async () => {
      await Promise.allSettled([...document.fonts].map(face => face.load()))
      await document.fonts.ready
      const report = ${layout}
      report.diagrams = ${diagrams}
      report.screenOnlyVisible = [...document.querySelectorAll("[data-screen-only]")].some(el => el.getClientRects().length)
      document.documentElement.textContent = encodeURIComponent(JSON.stringify(report))
    })
  `
  // Use the gallery's offline policy with an exact hash for the layout probe.
  const hash = createHash("sha256").update(probe).digest("base64")
  const html = readFileSync(file, "utf8")
    .replace("script-src ", `script-src 'sha256-${hash}' `)
    .replace(/@media\s+print\b/g, "@media all")
    .replace(/@media\s+screen\b/g, "@media not all")
    .replace("</body>", () => `<script>${probe}</script></body>`)
  assert.ok(html.includes(hash) && html.includes("default-src 'none'"), "Missing offline preview policy")
  writeFileSync(file, html)
  const dom = execFileSync(process.env.CHROME_BIN || "google-chrome", [
    "--headless", "--disable-background-networking", "--dump-dom", "--virtual-time-budget=5000",
    `--user-data-dir=${join(dir, "profile")}`, pathToFileURL(file).href,
  ], { encoding: "utf8", timeout: 30000, maxBuffer: 16 * 1024 * 1024 })
  const result = dom.match(/<html[^>]*>(%7B.*%7D)<\/html>/)?.[1]
  assert.ok(result, "Chrome did not return the preview layout report")
  const report = JSON.parse(decodeURIComponent(result))
  assert.equal(report.pages, generated.pages, "Page count differs from the generator report")
  assert.equal(report.screenOnlyVisible, false, "Print styles must hide the preview guide")
  assert.equal(report.ok, true, JSON.stringify(report))
  assert.deepEqual(report.diagrams.issues, [])
  assert.ok(report.fonts.length > 0 && report.fonts.every(font => font.status === "loaded"),
    `Failed to load embedded fonts: ${JSON.stringify(report.fonts)}`)
  console.log(`Checked ${report.pages} preview slides and ${report.fonts.length} embedded font faces.`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
