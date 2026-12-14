import { describe, expect, test } from "bun:test"
import { readdir, readFile } from "node:fs/promises"
import { resolve } from "node:path"
import catalog from "../catalog.json"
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

  test("lists active skills first and keeps deprecated installation links in a collapsed section", async () => {
    const [skills, readme] = await Promise.all([loadSkills(), readFile(resolve(ROOT, "README.md"), "utf8")])
    const active = skills.filter(skill => skill.status !== "deprecated").map(skill => skill.name)
    const deprecated = skills.filter(skill => skill.status === "deprecated").map(skill => skill.name)
    expect(catalog.skills.map(skill => skill.name)).toEqual([...active, ...deprecated])

    const section = readme.match(/<!-- catalog:start -->([\s\S]*?)<!-- catalog:end -->/)?.[1] ?? ""
    const html = Bun.markdown.html(section, { tables: true })
    const links = (markup: string) => [...markup.matchAll(/href="skills\/([^/]+)\/"/g)].map(match => match[1])
    const table = html.match(/<table>[\s\S]*?<\/table>/)?.[0] ?? ""
    const collapsed = html.match(/<details>[\s\S]*?<\/details>/)?.[0] ?? ""
    expect(links(table)).toEqual(active)
    expect(links(collapsed)).toEqual(deprecated)
    expect(Boolean(collapsed)).toBe(deprecated.length > 0)
  })
})
