import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { repositoryRoot } from "./skill-data"

export const OPENCODE_SKILLS = ["check-that-work", "ace"] as const

export function openCodeFiles(config: string) {
  return OPENCODE_SKILLS.flatMap(
    (name) =>
      [
        [join(repositoryRoot, "skills", name), join(config, "skills", name)],
        [join(repositoryRoot, "adapters", "opencode", "command", `${name}.md`), join(config, "commands", `${name}.md`)],
      ] as const,
  )
}

export async function openCodeMajor(): Promise<1 | 2 | undefined> {
  const executable = Bun.which("opencode")
  if (!executable) return undefined
  const data = await mkdtemp(join(tmpdir(), "opencode-version-"))
  try {
    const result = Bun.spawnSync([executable, "--version"], {
      env: { ...Bun.env, XDG_DATA_HOME: data },
      stdin: "ignore",
    })
    if (result.exitCode !== 0)
      throw new Error(`Could not determine OpenCode version: ${result.stderr.toString().trim()}`)
    const version = result.stdout.toString().trim()
    const major = /^(?:opencode\s+)?v?([12])\.\d+\.\d+/i.exec(version)?.[1]
    if (!major) throw new Error(`Unsupported OpenCode version: ${version}`)
    return major === "1" ? 1 : 2
  } finally {
    await rm(data, { recursive: true, force: true })
  }
}
