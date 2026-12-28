import { createHash } from "node:crypto"
import { dirname, resolve, win32 } from "node:path"
import { inspectPath } from "./input.ts"
import { PROFILE_SECTIONS, isRiskBearing } from "./policy.ts"
import { RULES, RULE_BY_ID } from "./registry.ts"
import { inlineLinks, locationReader, parseMarkdownRegions, protectedSectionLines } from "./regions.ts"
import { type DocumentResult, type Finding, type Location, type PrepdocConfig, type ResolvedProfile, type Rule, type ScanResult, SCHEMA_VERSION, RULESET_VERSION } from "./types.ts"

const EXCERPT_LENGTH = 96
const REDACTED = "[redacted]"
const WINDOWS_DRIVE_PATH = /^[a-z]:(?:[\\/]|%2f|%5c)/i
const EXTERNAL_TARGET = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i
const REFERENCE = /^ {0,3}\[([^\]]+)\]:\s*(?:<([^>]+)>|(\S+))/gm
const REFERENCE_LINK = /!?\[([^\]]+)\]\[([^\]]*)\]/g

export type ScanDocumentOptions = {
  file: string
  absoluteFile?: string
  root?: string
  redact?: boolean
  source: string
  profile: ResolvedProfile
  config: PrepdocConfig
}

function clip(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ")
  return trimmed.length <= EXCERPT_LENGTH ? trimmed : `${trimmed.slice(0, EXCERPT_LENGTH - 3)}...`
}

function normalized(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase()
}

function fingerprint(file: string, rule: string, evidence: string, occurrence: number): string {
  return createHash("sha256").update(`${file}\u0000${rule}\u0000${normalized(evidence)}\u0000${occurrence}`).digest("hex").slice(0, 16)
}

function applies(rule: Rule, profile: ResolvedProfile): boolean {
  return rule.profiles === "all" || rule.profiles.includes(profile)
}

function maskTerminology(text: string, accepted: readonly string[]): string {
  const chars = text.split("")
  for (const term of ["WCAG Essential", ...accepted]) {
    if (!term) continue
    const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu")
    for (const match of text.matchAll(pattern)) {
      const start = match.index
      if (start === undefined) continue
      const end = start + match[0].length
      if (/[\p{L}\p{N}_]/u.test(text[start - 1] ?? "") || /[\p{L}\p{N}_]/u.test(text[end] ?? "")) continue
      for (let index = start; index < end; index += 1) if (chars[index] !== "\n") chars[index] = " "
    }
  }
  return chars.join("")
}

function localTarget(raw: string, directory: string, root: string): { missing: string } | "unchecked" | undefined {
  const target = raw.replace(/^<|>$/g, "").replace(/\\([\\()[\]<> ])/g, "$1")
  if (WINDOWS_DRIVE_PATH.test(target)) return "unchecked"
  if (!target || EXTERNAL_TARGET.test(target)) return undefined
  const pathname = target.split(/[?#]/, 1)[0] ?? ""
  if (!pathname) return undefined
  try {
    const decoded = decodeURIComponent(pathname)
    if (win32.isAbsolute(decoded) || decoded.includes("\0") || decoded.includes("\\") || EXTERNAL_TARGET.test(decoded)) return "unchecked"
    const entry = inspectPath(root, resolve(directory, decoded))
    if (entry === "missing") return { missing: decoded }
    if (entry === "unchecked" || (!entry.isFile() && !entry.isDirectory())) return "unchecked"
  } catch {
    return "unchecked"
  }
  return undefined
}

function linkTargets(source: string): Array<{ index: number; target: string }> {
  const references = new Map<string, string>()
  for (const match of source.matchAll(REFERENCE)) {
    const label = normalized(match[1] ?? "")
    const target = match[2] ?? match[3]
    if (label && target && !/^[\^@]/.test(label) && !references.has(label)) references.set(label, target)
  }
  const targets: Array<{ index: number; target: string }> = []
  for (const link of inlineLinks(source)) targets.push({ index: link.start, target: link.target })
  for (const match of source.matchAll(REFERENCE_LINK)) {
    const target = references.get(normalized(match[2] || match[1] || ""))
    if (target && match.index !== undefined) targets.push({ index: match.index, target })
  }
  for (const match of source.matchAll(/!?\[([^\]]+)\](?![\[(]|:)/g)) {
    const target = references.get(normalized(match[1] ?? ""))
    if (target && match.index !== undefined && source[match.index - 1] !== "]") targets.push({ index: match.index, target })
  }
  return targets
}

function sourceOffsetForLine(source: string, line: number): number {
  let offset = 0
  for (let current = 1; current < line; current += 1) {
    const next = source.indexOf("\n", offset)
    if (next === -1) return source.length
    offset = next + 1
  }
  return offset
}

function findRule(id: string): Rule {
  const rule = RULE_BY_ID.get(id)
  if (!rule) throw new Error(`Unknown registered rule ${id}.`)
  return rule
}

export function scanDocument(options: ScanDocumentOptions): DocumentResult {
  const { source, file, profile, config } = options
  const regions = parseMarkdownRegions(source)
  if (regions.generatedReason) return { file, profile, skipped: { reason: regions.generatedReason }, findings: [] }
  const protectedLines = protectedSectionLines(regions.headings, source.split(/\n/).length, config.protectedSections)
  const locate = locationReader(source)
  const results: Finding[] = []
  const occurrences = new Map<string, number>()
  const add = (rule: Rule, offset: number, evidence: string): void => {
    if (!applies(rule, profile) || config.disabledRules.includes(rule.id)) return
    const location = locate(offset)
    if (protectedLines.has(location.line)) return
    const countKey = `${rule.id}\u0000${normalized(evidence)}`
    const occurrence = occurrences.get(countKey) ?? 0
    occurrences.set(countKey, occurrence + 1)
    const heading = regions.headings.findLast((item) => item.start <= offset)
    results.push({
      fingerprint: fingerprint(file, rule.id, evidence, occurrence),
      rule: rule.id,
      category: rule.category,
      severity: config.severityOverrides[rule.id] ?? rule.severity,
      confidence: rule.confidence,
      file,
      location,
      evidence: options.redact ? REDACTED : clip(evidence),
      action: rule.action,
      autofix: rule.autofix,
      profile,
      section: { line: heading?.line ?? 0, heading: options.redact ? REDACTED : heading?.title ?? "(before the first heading)" },
    })
  }

  if (regions.unclosedFrontmatter) add(findRule("frontmatter-unclosed"), 0, regions.unclosedFrontmatter.text)
  if (regions.unclosedFence) add(findRule("fence-unclosed"), sourceOffsetForLine(source, regions.unclosedFence.line), regions.unclosedFence.text)

  for (const fence of regions.fences) {
    if (!fence.info) add(findRule("fence-nolang"), sourceOffsetForLine(source, fence.line), fence.text)
  }

  let previousDepth = 0
  let roots = 0
  for (const heading of regions.headings) {
    if (protectedLines.has(heading.line)) continue
    if ((previousDepth && heading.depth > previousDepth + 1) || (!previousDepth && heading.depth > (profile === "pr" ? 2 : 1))) {
      add(findRule("heading-skip"), heading.start, source.slice(heading.start, heading.end))
    }
    if (heading.depth === 1) {
      roots += 1
      if (roots > 1) add(findRule("heading-one"), heading.start, source.slice(heading.start, heading.end))
    }
    previousDepth = heading.depth
  }
  for (const table of regions.tables) {
    if (table.columns < 2 || table.rows < 1) add(findRule("table-underfit"), sourceOffsetForLine(source, table.line), table.text)
    for (const cell of table.extraCells) add(findRule("table-extra-cell"), cell.offset, cell.text)
  }
  const directory = dirname(resolve(options.absoluteFile ?? file))
  const uncheckedLinks: Location[] = []
  for (const link of linkTargets(regions.linkSource)) {
    const location = locate(link.index)
    if (protectedLines.has(location.line) || config.disabledRules.includes("link-dead")) continue
    const target = localTarget(link.target, directory, options.root ?? directory)
    if (target === "unchecked") uncheckedLinks.push(location)
    else if (target) add(findRule("link-dead"), link.index, target.missing)
  }

  const present = new Set(regions.headings.map((heading) => normalized(heading.title)))
  if (profile === "readme") {
    for (const title of present) {
      const verb = title.match(/^(install|use|using) (?:a|an|the|this|your) /)?.[1]
      if (verb) present.add(verb)
    }
  }
  for (const aliases of PROFILE_SECTIONS[profile]) {
    if (!aliases.some((alias) => present.has(alias.toLowerCase()))) add(findRule("section-missing"), 0, aliases.join(" / "))
  }

  const riskBearing = isRiskBearing(file, source, profile)
  const prose = regions.prose.split("\n").map((line, index) => protectedLines.has(index + 1) ? " ".repeat(line.length) : line).join("\n")
  const terminologyMasked = maskTerminology(prose, config.acceptedTerminology)
  for (const rule of RULES) {
    if (!rule.detect || !applies(rule, profile)) continue
    if (rule.id === "tell-curly" && config.houseStyle.allowCurlyQuotes) continue
    if (riskBearing && rule.id === "tell-hedge") continue
    for (const match of rule.detect(terminologyMasked)) {
      add(rule, match.index, match.text)
    }
  }
  const dashes = [...prose.matchAll(/—/g)]
  const words = [...prose.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu)].length
  if (dashes.length >= 2 && dashes.length * config.houseStyle.emDashWordsPerOccurrence > words) add(findRule("tell-emdash"), dashes[0]?.index ?? 0, `${dashes.length} em dashes in ${words} prose words`)

  results.sort((left, right) => left.location.line - right.location.line || left.location.column - right.location.column || left.rule.localeCompare(right.rule) || left.fingerprint.localeCompare(right.fingerprint))
  return { file, profile, findings: results, ...(uncheckedLinks.length ? { uncheckedLinks } : {}) }
}

export function buildResult(documents: DocumentResult[]): ScanResult {
  const profiles = new Set(documents.map((document) => document.profile))
  const summary = { structural: 0, factualGap: 0, stylistic: 0 }
  for (const document of documents) for (const finding of document.findings) summary[finding.category] += 1
  return { schemaVersion: SCHEMA_VERSION, rulesetVersion: RULESET_VERSION, profile: profiles.size <= 1 ? documents[0]?.profile ?? "generic" : "mixed", documents, findings: documents.flatMap((document) => document.findings), summary }
}

export function visibleFindings(result: ScanResult, strict: boolean): Finding[] {
  return result.documents.flatMap((document) => document.findings).filter((finding) => strict || finding.severity !== "LOW")
}
