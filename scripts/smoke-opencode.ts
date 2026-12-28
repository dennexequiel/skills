import { randomBytes } from "node:crypto"
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { OPENCODE_SKILLS, isolatedOpenCodeEnv, openCodeFiles, openCodeMajor } from "./opencode"

const DISCOVERY_TIMEOUT_MS = 20_000
const POLL_INTERVAL_MS = 250

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function hasPortableEntries(response: unknown): boolean {
  if (!isRecord(response) || !Array.isArray(response.data)) return false
  const names = response.data.filter(isRecord).map((item) => item.id ?? item.name)
  return OPENCODE_SKILLS.every((name) => names.filter((value) => value === name).length === 1)
}

async function checkDiscovery(staging: string, workspace: string): Promise<void> {
  const password = randomBytes(24).toString("hex")
  const server = Bun.spawn(["opencode", "serve", "--hostname", "127.0.0.1", "--port", "0"], {
    cwd: workspace,
    env: {
      ...isolatedOpenCodeEnv(staging),
      OPENCODE_SERVER_PASSWORD: password,
    },
    stdin: "ignore",
    stdout: "pipe",
    stderr: "inherit",
  })
  const timer = setTimeout(() => server.kill("SIGKILL"), DISCOVERY_TIMEOUT_MS)
  try {
    const signal = AbortSignal.timeout(DISCOVERY_TIMEOUT_MS)
    let output = ""
    for await (const chunk of server.stdout) {
      output += Buffer.from(chunk).toString()
      const address = output.match(/http:\/\/127\.0\.0\.1:\d+(?=\D)/)?.[0]
      if (!address) continue
      const check = async (endpoint: string) => {
        const url = new URL(`/api/${endpoint}`, address)
        url.searchParams.set("directory", workspace)
        const response = await fetch(url, {
          headers: { Authorization: `Basic ${Buffer.from(`opencode:${password}`).toString("base64")}` },
          redirect: "error",
          signal,
        })
        if (!response.ok) throw new Error(`OpenCode ${endpoint} discovery failed: HTTP ${response.status}`)
        return hasPortableEntries(await response.json())
      }
      // Discovery populates asynchronously after the server starts accepting requests.
      while (!signal.aborted && server.exitCode === null) {
        const [commands, skills] = await Promise.all([check("command"), check("skill")])
        if (commands && skills) {
          console.log(`OpenCode 2 discovered both commands and skills: ${OPENCODE_SKILLS.join(", ")}`)
          return
        }
        await Bun.sleep(POLL_INTERVAL_MS)
      }
      break
    }
    throw new Error(`OpenCode did not discover the staged commands and skills: ${OPENCODE_SKILLS.join(", ")}`)
  } finally {
    server.kill()
    await server.exited
    clearTimeout(timer)
  }
}

async function smoke(): Promise<void> {
  if (await openCodeMajor() !== 2) throw new Error("OpenCode discovery smoke check requires OpenCode 2")
  const staging = await mkdtemp(join(tmpdir(), "skills-opencode-smoke-"))
  try {
    const config = isolatedOpenCodeEnv(staging).OPENCODE_CONFIG_DIR
    const workspace = join(staging, "workspace")
    await mkdir(workspace)
    await Promise.all(
      openCodeFiles(config).map(async ([source, destination]) => {
        await mkdir(dirname(destination), { recursive: true })
        await cp(source, destination, { recursive: true })
      }),
    )
    await checkDiscovery(staging, workspace)
  } finally {
    await rm(staging, { force: true, recursive: true })
  }
}

if (import.meta.main) await smoke()
