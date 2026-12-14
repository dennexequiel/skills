import { readFile, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { loadSkills, repositoryRoot } from "./skill-data"

const CATALOG_SCHEMA_VERSION = 1
const START_MARKER = "<!-- catalog:start -->"
const END_MARKER = "<!-- catalog:end -->"
const WRITE_OPTION = "--write"

const shouldWrite = process.argv.includes(WRITE_OPTION)
const skills = await loadSkills()

const entries = skills.map((skill) => ({
  name: skill.name,
  displayName: skill.displayName,
  description: skill.description,
  summary: skill.summary,
  status: skill.status,
  areas: skill.areas,
  path: `skills/${skill.name}`,
}))
const active = entries.filter((skill) => skill.status !== "deprecated")
const deprecated = entries.filter((skill) => skill.status === "deprecated")
const catalog = { schemaVersion: CATALOG_SCHEMA_VERSION, skills: [...active, ...deprecated] }

const catalogContent = `${JSON.stringify(catalog, null, 2)}\n`
const section = [START_MARKER]
if (active.length) {
  section.push(
    "| Skill | Status | Areas | Purpose |",
    "| --- | --- | --- | --- |",
    ...active.map((skill) => `| [${skill.displayName}](${skill.path}/) | ${skill.status} | ${skill.areas.join(", ")} | ${skill.summary} |`),
  )
}
if (deprecated.length) {
  section.push(
    "",
    "<details>",
    `<summary>Deprecated skills (${deprecated.length})</summary>`,
    "",
    ...deprecated.map((skill) => `- [${skill.displayName}](${skill.path}/) — ${skill.summary}`),
    "",
    "</details>",
  )
}
section.push(END_MARKER)

const catalogPath = resolve(repositoryRoot, "catalog.json")
const readmePath = resolve(repositoryRoot, "README.md")
const readme = await readFile(readmePath, "utf8")
const markerPattern = new RegExp(`${START_MARKER}[\\s\\S]*?${END_MARKER}`)
if (!markerPattern.test(readme)) throw new Error("README.md has no generated catalog markers")
const nextReadme = readme.replace(markerPattern, () => section.join("\n"))

if (shouldWrite) {
  await writeFile(catalogPath, catalogContent, "utf8")
  await writeFile(readmePath, nextReadme, "utf8")
  console.log(`Generated catalog for ${skills.length} skill${skills.length === 1 ? "" : "s"}`)
} else {
  const existingCatalog = await readFile(catalogPath, "utf8").catch(() => "")
  if (existingCatalog !== catalogContent || readme !== nextReadme) {
    throw new Error("Generated catalog is stale. Run bun run generate:catalog.")
  }
  console.log(`Verified generated catalog for ${skills.length} skill${skills.length === 1 ? "" : "s"}`)
}
