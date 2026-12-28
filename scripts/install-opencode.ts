import { cp, lstat, mkdir, mkdtemp, rename, rm } from "node:fs/promises"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { openCodeFiles, openCodeMajor } from "./opencode"

const FORCE_OPTION = "--force"
const HELP_OPTION = "--help"

async function inspectDestination(path: string) {
  try {
    return await lstat(path)
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined
    throw error
  }
}

// A complete replacement avoids leaving obsolete files in a skill. Keep any unrestored
// backup outside the command and skill discovery directories.
export async function replaceManagedDestination(source: string, destination: string, move = rename): Promise<void> {
  const config = dirname(dirname(destination))
  const transaction = await mkdtemp(join(config, ".opencode-install-"))
  const staged = join(transaction, "staged")
  const backup = join(transaction, "backup")
  let preserveBackup = false
  try {
    await cp(source, staged, { recursive: true })
    await move(destination, backup)
    try {
      await move(staged, destination)
    } catch (error) {
      try {
        await move(backup, destination)
      } catch (restoreError) {
        preserveBackup = true
        throw new AggregateError(
          [error, restoreError],
          `Could not replace or restore ${destination}. Recover the original from ${backup}.`,
        )
      }
      throw new Error(`Could not replace ${destination}. Restored the original.`, { cause: error })
    }
  } finally {
    if (!preserveBackup) await rm(transaction, { force: true, recursive: true })
  }
}

async function install(options: string[]): Promise<void> {
  const unknown = options.filter((option) => option !== FORCE_OPTION && option !== HELP_OPTION)
  if (unknown.length) throw new Error(`Unknown option: ${unknown.join(", ")}`)
  if (options.includes(HELP_OPTION)) {
    console.log("Usage: bun run install:opencode [--force]")
    console.log("Install portable skills and commands for OpenCode 1 or 2. No plugins or saved missions are managed.")
    return
  }

  await openCodeMajor()
  const config = process.env.OPENCODE_CONFIG_DIR ?? join(homedir(), ".config", "opencode")
  if (!config.trim()) throw new Error("OPENCODE_CONFIG_DIR must not be empty")
  const files = openCodeFiles(config)
  const conflicts = new Set<string>()
  for (const [source, destination] of files) {
    const parent = await inspectDestination(dirname(destination))
    if (parent && !parent.isDirectory()) throw new Error(`Expected a directory at ${dirname(destination)}`)
    const existing = await inspectDestination(destination)
    if (!existing) continue
    const directory = (await lstat(source)).isDirectory()
    if (directory ? !existing.isDirectory() : !existing.isFile()) {
      throw new Error(`Refusing to replace unexpected OpenCode destination ${destination}`)
    }
    conflicts.add(destination)
  }
  if (!options.includes(FORCE_OPTION) && conflicts.size) {
    throw new Error(
      `OpenCode installation would overwrite:\n${[...conflicts].join("\n")}\nRe-run with --force after reviewing them.`,
    )
  }

  for (const [source, destination] of files) {
    if (conflicts.has(destination)) {
      await replaceManagedDestination(source, destination)
    } else {
      await mkdir(dirname(destination), { recursive: true })
      await cp(source, destination, { recursive: true, force: false, errorOnExist: true })
    }
  }

  console.log(`Installed portable Check That Work and Ace skills and commands in ${config}`)
  console.log("Existing plugins and saved missions are untouched. Before restarting, see adapters/opencode/README.md for migration.")
}

if (import.meta.main) await install(process.argv.slice(2))
