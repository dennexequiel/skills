import { describe, expect, test } from "bun:test"
import { execFileSync } from "node:child_process"
import { lstat, readdir, readFile } from "node:fs/promises"
import { resolve } from "node:path"
import catalog from "../catalog.json"
import deprecatedCatalog from "../docs/deprecated-skills.json"
import { loadSkills } from "../scripts/skill-data"

const ROOT = resolve(import.meta.dir, "..")
const VERSION_MANIFESTS = ["package.json", ".claude-plugin/plugin.json"]
const PLUGIN_MANIFEST = ".claude-plugin/plugin.json"
const MARKETPLACE_MANIFEST = ".claude-plugin/marketplace.json"

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function requireObject(value: unknown, source: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${source} must contain a JSON object`)
  }
  return value
}

function requireString(record: Record<string, unknown>, field: string, source: string): string {
  const value = record[field]
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${source} must contain a non-empty ${field}`)
  }
  return value
}

async function readManifest(path: string): Promise<Record<string, unknown>> {
  const source = await readFile(resolve(ROOT, path), "utf8")
  const manifest: unknown = JSON.parse(source)
  return requireObject(manifest, path)
}

describe("Repository invariants", () => {
  test("keeps every version-bearing manifest on the single repository version", async () => {
    const versions = await Promise.all(VERSION_MANIFESTS.map(async (path) => {
      const manifest = await readManifest(path)
      return [path, requireString(manifest, "version", path)] as const
    }))
    const [reference] = versions
    if (!reference) throw new Error("No version-bearing manifests were configured")
    for (const [path, version] of versions) {
      expect(`${path}@${version}`).toBe(`${path}@${reference[1]}`)
    }
  })

  test("keeps the marketplace install name aligned with the plugin name", async () => {
    const plugin = await readManifest(PLUGIN_MANIFEST)
    const marketplace = await readManifest(MARKETPLACE_MANIFEST)
    const plugins = marketplace.plugins
    if (!Array.isArray(plugins) || !plugins.length) {
      throw new Error(`${MARKETPLACE_MANIFEST} must contain at least one plugin`)
    }
    const marketplacePlugin = requireObject(plugins[0], `${MARKETPLACE_MANIFEST} plugins[0]`)

    expect(requireString(marketplacePlugin, "name", `${MARKETPLACE_MANIFEST} plugins[0]`))
      .toBe(requireString(plugin, "name", PLUGIN_MANIFEST))
    expect(requireString(marketplacePlugin, "description", `${MARKETPLACE_MANIFEST} plugins[0]`))
      .toBe(requireString(plugin, "description", PLUGIN_MANIFEST))
  })

  test("keeps the collection description consistent and independent of the current skills", async () => {
    const [pkg, plugin, marketplace, readme, entries] = await Promise.all([
      readManifest("package.json"),
      readManifest(PLUGIN_MANIFEST),
      readManifest(MARKETPLACE_MANIFEST),
      readFile(resolve(ROOT, "README.md"), "utf8"),
      readdir(resolve(ROOT, "skills"), { withFileTypes: true }),
    ])
    const description = requireString(pkg, "description", "package.json")
    expect(plugin.description).toBe(description)
    expect(marketplace.description).toBe(description)
    expect(readme).toContain(description)
    for (const entry of entries) {
      if (entry.isDirectory()) expect(description.toLowerCase()).not.toContain(entry.name.replace(/-/g, " "))
    }
  })

  test("keeps discovery separate from migration guidance while the plugin ships both groups", async () => {
    const [skills, readme, guide, plugin] = await Promise.all([
      loadSkills(),
      readFile(resolve(ROOT, "README.md"), "utf8"),
      readFile(resolve(ROOT, "docs/deprecated-skills.md"), "utf8"),
      readManifest(PLUGIN_MANIFEST),
    ])
    const active = skills.filter(skill => skill.status !== "deprecated").map(skill => skill.name)
    const deprecated = skills.filter(skill => skill.status === "deprecated").map(skill => skill.name)
    expect(catalog.skills.map(skill => skill.name)).toEqual(active)
    expect(deprecatedCatalog.skills.map(skill => skill.name)).toEqual(deprecated)
    expect(deprecatedCatalog.schemaVersion).toBe(catalog.schemaVersion)
    expect(plugin.skills).toEqual(expect.arrayContaining(skills.map(skill => `./skills/${skill.name}`)))
    expect(plugin.skills).toHaveLength(skills.length)

    const section = readme.match(/<!-- catalog:start -->([\s\S]*?)<!-- catalog:end -->/)?.[1] ?? ""
    const html = Bun.markdown.html(section, { tables: true })
    const migration = Bun.markdown.html(guide, { tables: true })
    const rows = (markup: string) => [...markup.matchAll(/<td><a href="(?:\.\.\/)?skills\/([^/]+)\/"/g)].map(match => match[1])
    expect(rows(html)).toEqual(active)
    expect(rows(migration)).toEqual(deprecated)
    expect(html.match(/href="docs\/deprecated-skills\.md"/g) ?? []).toHaveLength(deprecated.length ? 1 : 0)
    for (const name of deprecated) expect(migration).toContain(`<code>--skill ${name}</code>`)
  })

  test("keeps deprecated skill names out of tracked root entries and top-level text", async () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
    const entries = new Set(tracked.split("\0").filter(Boolean).map(path => path.replace(/\/.*/, "")))
    const words = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `
    const deprecated = (await loadSkills()).filter(skill => skill.status === "deprecated")
    const names = new Set(deprecated.flatMap(skill => [words(skill.name), words(skill.displayName)]))
    await Promise.all([...entries].map(async entry => {
      const path = resolve(ROOT, entry)
      const text = (await lstat(path)).isFile() ? await readFile(path, "utf8") : ""
      for (const name of names) {
        const found = words(entry).includes(name) || words(text).includes(name)
        expect(found, `${entry} mentions deprecated skill ${name.trim()}`).toBe(false)
      }
    }))
  })
})
