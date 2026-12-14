import { cp, mkdir, mkdtemp, readFile, rename, rm, stat } from "node:fs/promises"
import { homedir, tmpdir } from "node:os"
import { basename, dirname, join } from "node:path"
import { openCodeFiles, openCodeMajor } from "./opencode"
import { repositoryRoot } from "./skill-data"

const FORCE_OPTION = "--force"
const HELP_OPTION = "--help"
const PLUGIN_PACKAGE = "@opencode-ai/plugin"
const CONFIG_ROOT = process.env.OPENCODE_CONFIG_DIR ?? join(homedir(), ".config", "opencode")
const CONFIG_PACKAGE_PATH = join(CONFIG_ROOT, "package.json")
const OPTIONS = process.argv.slice(2)
const PLUGIN_ENTRY = join(repositoryRoot, "adapters", "opencode", "plugin", "ace.ts")
const PLUGIN_DESTINATION = join(CONFIG_ROOT, "plugins", "ace.ts")

const unknownOptions = OPTIONS.filter((option) => option !== FORCE_OPTION && option !== HELP_OPTION)
if (unknownOptions.length) throw new Error(`Unknown option: ${unknownOptions.join(", ")}`)
if (OPTIONS.includes(HELP_OPTION)) {
  console.log("Usage: bun run install:opencode [--force]")
  console.log("Installs both skills and commands. OpenCode 1 also gets the Ace automation plugin.")
  process.exit(0)
}
const force = OPTIONS.includes(FORCE_OPTION)
const skills = openCodeFiles(CONFIG_ROOT)
const portable = (await openCodeMajor()) === 2

function isMissingFileError(error: unknown): boolean {
  return (error as { code?: string }).code === "ENOENT"
}

// Recursive copy merges directories, which leaves files that a newer version deleted. Staging a
// complete copy and swapping it keeps the previous contents recoverable if the swap fails.
async function replaceManagedDestination(source: string, destination: string): Promise<void> {
  const parent = dirname(destination)
  await mkdir(parent, { recursive: true })
  const transaction = await mkdtemp(join(parent, `.${basename(destination)}-install-`))
  const staged = join(transaction, "staged")
  const backup = join(transaction, "backup")
  try {
    await cp(source, staged, { recursive: true })
    const existing = await stat(destination).catch(() => undefined)
    if (existing) await rename(destination, backup)
    try {
      await rename(staged, destination)
    } catch (error) {
      if (existing) await rename(backup, destination)
      throw new Error(
        `Could not replace managed OpenCode destination ${destination}: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  } finally {
    await rm(transaction, { force: true, recursive: true })
  }
}

if (!force) {
  const conflicts: string[] = []
  const destinations = skills.map(([, destination]) => destination)
  if (!portable) destinations.push(PLUGIN_DESTINATION)
  for (const destination of destinations) {
    if (await stat(destination).catch(() => undefined)) conflicts.push(destination)
  }
  if (conflicts.length) {
    throw new Error(
      `OpenCode installation would overwrite:\n${conflicts.join("\n")}\nRe-run with --force after reviewing them.`,
    )
  }
}

async function buildPlugin(buildDirectory: string): Promise<string> {
  const repositoryPackage = JSON.parse(await readFile(join(repositoryRoot, "package.json"), "utf8")) as {
    devDependencies?: Record<string, string>
  }
  const requiredPluginVersion = repositoryPackage.devDependencies?.[PLUGIN_PACKAGE]
  if (!requiredPluginVersion) throw new Error(`${PLUGIN_PACKAGE} must be pinned in the repository devDependencies`)
  const configPackage = JSON.parse(
    await readFile(CONFIG_PACKAGE_PATH, "utf8").catch((error: unknown) => {
      if (isMissingFileError(error)) return "{}"
      throw error
    }),
  ) as {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
  }
  const installedPluginVersion =
    configPackage.dependencies?.[PLUGIN_PACKAGE] ?? configPackage.devDependencies?.[PLUGIN_PACKAGE]

  if (installedPluginVersion && installedPluginVersion !== requiredPluginVersion) {
    throw new Error(
      `${CONFIG_ROOT} uses ${PLUGIN_PACKAGE}@${installedPluginVersion}; Ace requires ${requiredPluginVersion}. ` +
        "Review the OpenCode package compatibility before changing it.",
    )
  }

  if (!installedPluginVersion) {
    await mkdir(CONFIG_ROOT, { recursive: true })
    const install = Bun.spawn(["bun", "add", "--exact", `${PLUGIN_PACKAGE}@${requiredPluginVersion}`], {
      cwd: CONFIG_ROOT,
      stdin: "inherit",
      stdout: "inherit",
      stderr: "inherit",
    })
    if ((await install.exited) !== 0) throw new Error(`Could not install ${PLUGIN_PACKAGE}@${requiredPluginVersion}`)
  }

  const build = await Bun.build({
    entrypoints: [PLUGIN_ENTRY],
    external: [PLUGIN_PACKAGE],
    format: "esm",
    minify: false,
    target: "bun",
  })
  if (!build.success || build.outputs.length !== 1)
    throw new Error(
      `Could not bundle the Ace OpenCode adapter: ${build.logs.map((entry) => entry.message).join("; ") || "unexpected build output"}`,
    )
  const bundledPlugin = join(buildDirectory, "ace.ts")
  await Bun.write(bundledPlugin, build.outputs[0]!)
  console.log(`Verified ${PLUGIN_PACKAGE}@${requiredPluginVersion}`)
  return bundledPlugin
}

const buildDirectory = await mkdtemp(join(tmpdir(), "skills-opencode-build-"))
try {
  const managedCopies: (readonly [string, string])[] = [...skills]
  if (!portable) managedCopies.push([await buildPlugin(buildDirectory), PLUGIN_DESTINATION])
  for (const [source, destination] of managedCopies) {
    if (force) {
      await replaceManagedDestination(source, destination)
    } else {
      await mkdir(dirname(destination), { recursive: true })
      await cp(source, destination, { recursive: true })
    }
  }
} finally {
  await rm(buildDirectory, { force: true, recursive: true })
}

console.log(`Installed Check That Work and Ace in ${CONFIG_ROOT}`)
console.log(
  portable
    ? "OpenCode 2 uses portable commands. Existing plugins and saved missions are untouched."
    : "Restart OpenCode 1 and run /ace status to verify the adapter.",
)
