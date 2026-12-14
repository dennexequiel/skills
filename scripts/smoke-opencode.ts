import { createHash, randomBytes } from "node:crypto"
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { OPENCODE_SKILLS, openCodeFiles, openCodeMajor } from "./opencode"
import { repositoryRoot } from "./skill-data"

const EXPECTED_STATUS_OUTPUT = "No Ace mission exists for this session."
const SMOKE_COMMAND = ["opencode", "run", "--format", "json", "--command", "ace", "status"]
const SMOKE_TIMEOUT_MS = 120_000
const DISCOVERY_TIMEOUT_MS = 20_000
const POLL_INTERVAL_MS = 250

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function hasCompletedAceStatusInvocation(stdout: string, expectedOutput = EXPECTED_STATUS_OUTPUT): boolean {
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue
    let event: unknown
    try {
      event = JSON.parse(line)
    } catch {
      continue
    }
    if (!isRecord(event) || event.type !== "tool_use" || !isRecord(event.part)) continue
    const part = event.part
    if (part.type !== "tool" || part.tool !== "ace_status" || !isRecord(part.state)) continue
    if (part.state.status === "completed" && part.state.output === expectedOutput) return true
  }
  return false
}

export function hasPortableEntries(response: unknown): boolean {
  if (!isRecord(response) || !Array.isArray(response.data)) return false
  const names = response.data.filter(isRecord).map((item) => item.id ?? item.name)
  return OPENCODE_SKILLS.every((name) => names.filter((value) => value === name).length === 1)
}

async function checkDiscovery(staging: string, config: string, workspace: string): Promise<void> {
  const password = randomBytes(24).toString("hex")
  const server = Bun.spawn(["opencode", "serve", "--hostname", "127.0.0.1", "--port", "0"], {
    cwd: workspace,
    env: {
      PATH: process.env.PATH,
      HOME: staging,
      XDG_CONFIG_HOME: join(staging, "settings"),
      XDG_DATA_HOME: join(staging, "data"),
      XDG_STATE_HOME: join(staging, "state"),
      XDG_CACHE_HOME: join(staging, "cache"),
      OPENCODE_CONFIG_DIR: config,
      OPENCODE_SERVER_PASSWORD: password,
      OPENCODE_DISABLE_MODELS_FETCH: "true",
      OPENCODE_DISABLE_AUTOUPDATE: "true",
      OPENCODE_DISABLE_DEFAULT_PLUGINS: "true",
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
  const major = await openCodeMajor()
  if (!major) throw new Error("OpenCode smoke check requires opencode on PATH")
  const staging = await mkdtemp(join(tmpdir(), "skills-opencode-smoke-"))
  try {
    const config = join(staging, "config")
    const workspace = join(staging, "workspace")
    await mkdir(workspace)
    await Promise.all(
      openCodeFiles(config).map(async ([source, destination]) => {
        await mkdir(dirname(destination), { recursive: true })
        await cp(source, destination, { recursive: true })
      }),
    )
    if (major === 2) {
      await checkDiscovery(staging, config, workspace)
      return
    }

    const adapter = resolve(repositoryRoot, "adapters/opencode/plugin/ace.ts")
    const adapterURL = pathToFileURL(adapter).href
    const sourceHash = createHash("sha256")
      .update(await Bun.file(adapter).text())
      .digest("hex")
    const sourceMarker = `Ace adapter source: ${sourceHash}`
    const wrapper = join(staging, "current-ace.mjs")
    // The marker comes from the exact function under test, so an older installed tool cannot pass.
    await writeFile(
      wrapper,
      `import { AcePlugin } from ${JSON.stringify(adapterURL)}
export const CurrentAceSmoke = async (context) => {
  const hooks = await AcePlugin(context)
  const status = hooks.tool?.ace_status
  if (!status) throw new Error("Current Ace adapter did not register ace_status")
  return { ...hooks, tool: { ...hooks.tool, ace_status: {
    ...status,
    execute: async (args, context) => (await status.execute(args, context)) + "\\n" + ${JSON.stringify(sourceMarker)},
  } } }
}
`,
    )
    const childProcess = Bun.spawn([...SMOKE_COMMAND, "--dir", workspace], {
      env: {
        ...Bun.env,
        OPENCODE_CONFIG_DIR: config,
        OPENCODE_CONFIG_CONTENT: JSON.stringify({ plugin: [pathToFileURL(wrapper).href] }),
        XDG_STATE_HOME: join(staging, "state"),
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    })
    const timer = setTimeout(() => childProcess.kill("SIGKILL"), SMOKE_TIMEOUT_MS)
    let exitCode: number
    let stdout: string
    let stderr: string
    try {
      ;[exitCode, stdout, stderr] = await Promise.all([
        childProcess.exited,
        new Response(childProcess.stdout).text(),
        new Response(childProcess.stderr).text(),
      ])
    } finally {
      clearTimeout(timer)
    }
    const output = `${stdout}\n${stderr}`
    if (exitCode !== 0) {
      throw new Error(
        `OpenCode Ace smoke test exited with ${exitCode} (timeout ${SMOKE_TIMEOUT_MS}ms); adapter ${adapter}:\n${output}`,
      )
    }
    if (!hasCompletedAceStatusInvocation(stdout, `${EXPECTED_STATUS_OUTPUT}\n${sourceMarker}`)) {
      throw new Error(`OpenCode did not emit a completed ace_status event from ${adapter}:\n${output}`)
    }
    if (
      createHash("sha256")
        .update(await Bun.file(adapter).text())
        .digest("hex") !== sourceHash
    ) {
      throw new Error(`Ace adapter changed during the smoke test: ${adapter}. Run the check against stable source.`)
    }

    console.log(`OpenCode invoked the current Ace adapter: ${sourceHash}`)
  } finally {
    await rm(staging, { force: true, recursive: true })
  }
}

if (import.meta.main) await smoke()
