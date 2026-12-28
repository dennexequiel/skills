import { describe, expect, test } from "bun:test"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import deprecatedCatalog from "../docs/deprecated-skills.json"
import { requireReleaseVersion } from "../scripts/release-version"

const root = resolve(import.meta.dir, "..")
const skill = await readFile(resolve(root, "skills/ace/SKILL.md"), "utf8")
const partnership = await readFile(
  resolve(root, "skills/ace/references/partnership.md"),
  "utf8",
)
const portfolio = await readFile(
  resolve(root, "skills/ace/references/portfolio.md"),
  "utf8",
)
const evidence = await readFile(
  resolve(root, "skills/ace/references/evidence.md"),
  "utf8",
)
const command = await readFile(
  resolve(root, "adapters/opencode/command/ace.md"),
  "utf8",
)
const aceCatalogEntry = deprecatedCatalog.skills.find(({ name }) => name === "ace")
const compatibility = await readFile(
  resolve(root, "docs/compatibility.md"),
  "utf8",
)
const repositoryReadme = await readFile(resolve(root, "README.md"), "utf8")
const aceReadme = await readFile(resolve(root, "skills/ace/README.md"), "utf8")

describe("Ace portable contract", () => {
  test("advertises optional modes to clients that support argument hints", () => {
    expect(skill).toContain(
      'argument-hint: "[deliver|learn|explore|decide] <mission>"',
    )
  })

  test("keeps consequential questions and reversible defaults together", () => {
    expect(skill).toContain("Ask a question only when")
    expect(skill).toContain("choose the safest reversible default")
    expect(partnership).toContain("Do not front-load hypothetical edge cases")
  })

  test("preserves distinct delivery and learning responsibilities", () => {
    expect(skill).toContain("In `deliver` mode")
    expect(skill).toContain("In `learn` mode")
    expect(skill).toContain(
      "let the user make the requested architecture or reasoning decisions",
    )
    expect(skill).toContain("one lightweight observable demonstration")
  })

  test("bounds initially open-ended missions with finite defaults", () => {
    expect(skill).toContain("`bound-first`")
    expect(skill).toContain(
      "20 continuation cycles, 60 minutes, and 3 consecutive stalled iterations",
    )
  })

  test("freezes portfolio scope and classifies later input", () => {
    expect(skill).toContain("Freeze the initial child-item list")
    expect(portfolio).toContain("The snapshot is the mission boundary")
    expect(portfolio).toContain(
      "A new child requires an explicit `mission-revision`",
    )
    for (const relationship of [
      "`criterion-feedback`",
      "`mission-revision`",
      "`separate-work`",
      "`status-only`",
    ]) {
      expect(skill).toContain(relationship)
    }
  })

  test("keeps evidence proportional without weakening proof", () => {
    expect(evidence).toContain("Use the least expensive authoritative check")
    expect(evidence).toContain(
      "Do not weaken proof merely to reduce Ace overhead",
    )
  })

  test("uses portable-lite and conditional references within route budgets", () => {
    expect(skill).toContain("use `portable-lite`")
    expect(skill).toContain(
      "does not provide durable persistence, hard transition guards",
    )
    expect(skill).toContain("For `ace-single`, do not load portfolio guidance")
    expect(skill).toContain(
      "Read [mission-state.md](references/mission-state.md) only when a state decision cannot be made",
    )
    expect(skill).toContain(
      "Read [evidence.md](references/evidence.md) only when authoritative proof is unclear",
    )
    expect(Buffer.byteLength(skill)).toBeLessThanOrEqual(12_000)
    expect(Buffer.byteLength(skill + portfolio)).toBeLessThanOrEqual(14_500)
  })

  test("requires evidence and finite terminal states", () => {
    for (const status of [
      "completed",
      "paused",
      "blocked",
      "limit-reached",
      "cancelled",
    ]) {
      expect(skill).toContain(`\`${status}\``)
    }
    expect(skill).toContain("fresh evidence proves every agreed criterion")
  })
})

describe("Ace distribution", () => {
  test("publishes honest maturity and per-skill compatibility metadata", () => {
    expect(aceCatalogEntry).toEqual(
      expect.objectContaining({
        name: "ace",
        status: "deprecated",
        areas: ["workflow", "autonomy"],
      }),
    )
    expect(compatibility).toContain("Format-compatible")
    expect(compatibility).toContain("Smoke-tested")
    expect(compatibility).toContain("Automation adapter")
    expect(compatibility).toContain(
      "| [Ace](../skills/ace/) | OpenCode 1 | Yes | Not yet | No |",
    )
    expect(compatibility).toContain(
      "| [Ace](../skills/ace/) | Claude Code | Yes | Yes (`bun run smoke:claude-code`) | No |",
    )
  })

  test("limits the integration gate to automated coverage the repository provides", () => {
    expect(compatibility).toContain(
      "The host discovery and invocation path has a reproducible smoke command",
    )
    expect(compatibility).toContain(
      "forced-upgrade regression tests when present",
    )
    expect(compatibility).not.toContain(
      "stopping, and upgrade behavior have automated smoke tests",
    )
  })

  test("keeps repository and skill installation guidance at the right scope", () => {
    expect(repositoryReadme).not.toContain("--skill ace")
    expect(repositoryReadme).not.toContain("Install Ace")
    expect(aceReadme).toContain("--skill ace")
    expect(aceReadme).toContain("--agent claude-code --global --yes")
    expect(aceReadme).toContain("v0.8.1")
  })

  test("uses an explicit handoff without operating saved missions", async () => {
    expect(command).toContain("`ace` skill")
    expect(command).toContain("ask for a redacted handoff")
    expect(skill).toContain("Never search for, read, migrate, modify or delete legacy mission files")
    expect(skill).toContain("Resume only with explicit user authorization")
    const guide = await readFile(resolve(root, "adapters/opencode/README.md"), "utf8")
    expect(guide).toContain("v0.8.1")
    expect(guide).toContain("plugins/ace.ts")
    expect(guide).toContain("${XDG_STATE_HOME:-~/.local/state}/opencode/ace/")
  })
})

describe("Repository releases", () => {
  test("accepts stable and prerelease SemVer", () => {
    expect(requireReleaseVersion("0.1.0")).toBe("0.1.0")
    expect(requireReleaseVersion("1.2.3-beta.1")).toBe("1.2.3-beta.1")
  })

  test("rejects ambiguous or prefixed versions", () => {
    for (const value of [
      "v1.2.3",
      "1.2",
      "01.2.3",
      "1.2.3-beta.01",
      "latest",
      undefined,
    ]) {
      expect(() => requireReleaseVersion(value)).toThrow("valid SemVer")
    }
  })
})
