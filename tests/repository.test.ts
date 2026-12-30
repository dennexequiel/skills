import { describe, expect, test } from "bun:test"
import { execFileSync } from "node:child_process"
import { lstat, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import catalog from "../catalog.json"
import deprecatedCatalog from "../docs/deprecated-skills.json"
import { loadSkills } from "../scripts/skill-data"
import directory from "../skills.sh.json"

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

async function publishedRootEntries(root: string): Promise<string[]> {
  const entries = await readdir(root)
  // Release archives have no Git index. In a checkout, inspect only tracked files.
  if (!entries.includes(".git")) return entries
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  return [...new Set(tracked.split("\0").filter(Boolean).map(path => path.replace(/\/.*/, "")))]
}

function skillWords(text: string): string {
  return ` ${text.toLowerCase().replace(/[^\p{L}\p{N}-]+/gu, " ").trim()} `
}

async function rootMentions(root: string, names: string[]): Promise<string[]> {
  const entries = await publishedRootEntries(root)
  const terms = [...new Set(names.map(skillWords))]
  const matches = await Promise.all(entries.map(async entry => {
    const path = resolve(root, entry)
    let text = (await lstat(path)).isFile() ? await readFile(path, "utf8") : ""
    if (entry === "skills.sh.json") {
      // The directory requires exact slugs to hide deprecated skills.
      const config = requireObject(JSON.parse(text), entry)
      delete config.hidden
      text = JSON.stringify(config)
    }
    const filename = skillWords(entry)
    const parts = filename.replaceAll("-", " ")
    const content = skillWords(text)
    return terms.filter(term => filename.includes(term) || parts.includes(term) || content.includes(term))
      .map(term => `${entry} mentions ${term.trim()}`)
  }))
  return matches.flat()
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

  test("the README shows the catalog before installation and the examples select active skills", async () => {
    const [readme, guide] = await Promise.all([
      readFile(resolve(ROOT, "README.md"), "utf8"),
      readFile(resolve(ROOT, "docs/installation.md"), "utf8"),
    ])
    const catalogEnd = readme.indexOf("<!-- catalog:end -->")
    expect(catalogEnd).toBeGreaterThan(-1)
    expect(readme.indexOf("\nnpx skills add dennexequiel/skills\n")).toBeGreaterThan(catalogEnd)
    expect(readme).toContain("npx skills list")
    expect(readme).toContain("(docs/installation.md)")

    const active = catalog.skills.map(skill => skill.name)
    for (const page of [readme, guide]) {
      const commands = [...page.matchAll(/^(?:npx|bunx) skills add dennexequiel\/skills --skill (\S+)/gm)]
      expect(commands.length).toBeGreaterThan(0)
      for (const command of commands) expect(active).toContain(command[1] ?? "")
    }
  })

  test("the plugin installation commands match the marketplace", async () => {
    const [guide, plugin, marketplace] = await Promise.all([
      readFile(resolve(ROOT, "docs/installation.md"), "utf8"),
      readManifest(PLUGIN_MANIFEST),
      readManifest(MARKETPLACE_MANIFEST),
    ])
    expect(guide).toContain("/plugin marketplace add dennexequiel/skills")
    expect(guide).toContain(`/plugin install ${plugin.name}@${marketplace.name}`)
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
    expect([...html.matchAll(/<td><code>([^<]+)<\/code><\/td>/g)].map(match => match[1])).toEqual(active)
    expect(rows(migration)).toEqual(deprecated)
    expect(html.match(/href="docs\/deprecated-skills\.md"/g) ?? []).toHaveLength(deprecated.length ? 1 : 0)
    for (const name of deprecated) expect(migration).toContain(`<code>--skill ${name}</code>`)
  })

  test("gives each active skill a linked example with a prompt and sample answer", async () => {
    const examples = await readFile(resolve(ROOT, "examples/README.md"), "utf8")
    const sections = Bun.markdown.html(examples, { tables: true }).split("<h2>").slice(1)
    expect(sections).toHaveLength(catalog.skills.length)
    for (const skill of catalog.skills) {
      const link = `href="../${skill.path}/README.md#use"`
      const section = sections.find(text => text.split("</h2>")[0]?.includes(link))
      if (!section) throw new Error(`Missing example link for ${skill.name}`)
      const prompt = section.match(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/)?.[1]
      expect(prompt).toContain(skill.name)
      const answer = section.split("</pre>")[1] ?? ""
      expect(answer.replace(/<[^>]+>/g, "").trim()).not.toBe("")
    }
  })

  test("groups each active skill once on skills.sh and hides deprecated skills", () => {
    const listed = directory.groupings.flatMap(group => group.skills)
    expect(listed.sort()).toEqual(catalog.skills.map(skill => skill.name).sort())
    expect([...directory.hidden].sort()).toEqual(deprecatedCatalog.skills.map(skill => skill.name).sort())
    expect(directory.redirects["prep-that-slide"]).toBe("prep-that-deck")
    for (const [source, target] of Object.entries(directory.redirects)) {
      expect(listed).not.toContain(source)
      expect(listed).toContain(target)
    }
  })

  test("keeps deprecated skill names out of public root content", async () => {
    const deprecated = (await loadSkills()).filter(skill => skill.status === "deprecated")
    const names = deprecated.flatMap(skill => [skill.name, skill.displayName])
    expect(await rootMentions(ROOT, names)).toEqual([])
  })

  test("only excludes the skills.sh hidden list when checking for deprecated names", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "skills-directory-"))
    try {
      const path = resolve(root, "skills.sh.json")
      await writeFile(path, JSON.stringify({ hidden: ["sample"] }))
      expect(await rootMentions(root, ["sample"])).toEqual([])
      const groupings = [{ title: "Sample", skills: ["current"] }]
      await writeFile(path, JSON.stringify({ hidden: ["sample"], groupings }))
      expect(await rootMentions(root, ["sample"])).toEqual(["skills.sh.json mentions sample"])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("checks source archives without treating a longer skill name as a deprecated command", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "catalog-archive-"))
    try {
      const readme = resolve(root, "README.md")
      await writeFile(readme, "Install with --skill sample-plus.")
      expect(await rootMentions(root, ["sample"])).toEqual([])
      await writeFile(readme, "Run /sample or install with --skill sample.")
      expect(await rootMentions(root, ["sample"])).toEqual(["README.md mentions sample"])
      await writeFile(resolve(root, "sample-report.md"), "")
      expect(await rootMentions(root, ["sample"])).toContain("sample-report.md mentions sample")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
