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

export function isolatedOpenCodeEnv(staging: string) {
  return {
    PATH: process.env.PATH,
    HOME: staging,
    XDG_CONFIG_HOME: join(staging, "settings"),
    XDG_DATA_HOME: join(staging, "data"),
    XDG_STATE_HOME: join(staging, "state"),
    XDG_CACHE_HOME: join(staging, "cache"),
    OPENCODE_CONFIG_DIR: join(staging, "config"),
    OPENCODE_DISABLE_MODELS_FETCH: "true",
    OPENCODE_DISABLE_AUTOUPDATE: "true",
    OPENCODE_DISABLE_DEFAULT_PLUGINS: "true",
  }
}

export async function openCodeMajor(): Promise<1 | 2> {
  const executable = Bun.which("opencode")
  if (!executable) throw new Error("OpenCode version check requires opencode on PATH")
  const staging = await mkdtemp(join(tmpdir(), "opencode-version-"))
  try {
    const result = Bun.spawnSync([executable, "--version"], {
      cwd: staging,
      env: isolatedOpenCodeEnv(staging),
      stdin: "ignore",
      timeout: 10_000,
    })
    if (result.exitCode !== 0)
      throw new Error(`Could not determine OpenCode version: ${result.stderr.toString().trim()}`)
    const version = result.stdout.toString().trim()
    const major = /^(?:opencode +)?v?([12])\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/i.exec(version)?.[1]
    if (!major) throw new Error(`Unsupported OpenCode version: ${version}`)
    return major === "1" ? 1 : 2
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}
