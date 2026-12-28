type Range = { start: number; end: number }

export type Heading = { line: number; depth: number; title: string; start: number; end: number }
export type Table = { line: number; columns: number; rows: number; text: string; extraCells: Array<{ offset: number; text: string }> }
export type MarkdownRegions = {
  prose: string
  linkSource: string
  fences: Array<{ line: number; info: string; text: string }>
  headings: Heading[]
  tables: Table[]
  unclosedFence?: { line: number; text: string }
  unclosedFrontmatter?: { line: number; text: string }
  generatedReason?: string
}

const FENCE = /^(?: {0,3})(`{3,}|~{3,})(.*)$/
const HEADING = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/
const FRONTMATTER = /^(---|\.\.\.)\s*$/
const QUOTE = /^ {0,3}>/
const INDENTED_CODE = /^(?: {4}|\t)/
const LIST_MARKER = /^ {0,3}(?:[-+*]|\d{1,9}[.)])([ \t]+|$)/
const THEMATIC_BREAK = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/
const TAB_WIDTH = 4
const REFERENCE_DEFINITION = /^ {0,3}\[[^\]]+\]:\s*\S/
const GENERATED_HEADER_LINES = 8
const GENERATED_NOTICE = /^(?:this is an? )?generated (?:by|file|document)\b/i
const GENERATED_FILE = /^(?:this )?(?:code|file|document) (?:(?:is|was) )?generated\b/i
const DO_NOT_EDIT = /^do not edit(?: this (?:file|document))?(?: manually| by hand)?[.!]?$/i
const TABLE_DIVIDER_CELL = /^\s*:?-{3,}:?\s*$/
const PATH_OR_COMMAND = /(?:\B(?:\.?\.?\/|\/)[A-Za-z0-9_.@%+~=:/\\-]+|\b(?:git|bun|node|npm|pnpm|yarn|curl|docker|kubectl)\s+[\w@./:=\-]+|\bv?\d+(?:\.\d+){1,3}\b)/g
const CITATION = /\[(?:@[^\]]+|\^[^\]]+)\]/g

function isGeneratedNotice(comment: string): boolean {
  const notice = comment.trim().replace(/\s+/g, " ").replace(/\b(?:auto[- ]?|automatically )generated\b/i, "generated")
  return /^@generated\b/i.test(notice) || GENERATED_NOTICE.test(notice) || GENERATED_FILE.test(notice) || DO_NOT_EDIT.test(notice)
}

function maskRange(chars: string[], start: number, end: number): void {
  for (let index = start; index < end; index += 1) {
    if (chars[index] !== "\n" && chars[index] !== "\r") chars[index] = " "
  }
}

function lineOffsets(source: string): number[] {
  const offsets = [0]
  for (let index = 0; index < source.length; index += 1) if (source[index] === "\n") offsets.push(index + 1)
  return offsets
}

function lineEnd(source: string, start: number): number {
  const end = source.indexOf("\n", start)
  return end === -1 ? source.length : end
}

function expandIndent(line: string): string {
  return line.replace(/^[ \t]+/, (prefix) => {
    let width = 0
    for (const char of prefix) width += char === "\t" ? TAB_WIDTH - width % TAB_WIDTH : 1
    return " ".repeat(width)
  })
}

// Indented code starts four columns past the current list item's content.
function listContent(line: string, indents: number[]): string {
  const width = line.search(/\S/)
  if (width < 0) return ""
  while (indents.length && width < (indents.at(-1) ?? 0)) indents.pop()
  const parent = indents.at(-1) ?? 0
  const content = line.slice(parent)
  if (THEMATIC_BREAK.test(content)) return content
  const marker = content.match(LIST_MARKER)
  if (!marker) return content
  const padding = marker[1]?.length ?? 0
  const start = marker[0].length - padding + (padding > 4 || !padding ? 1 : padding)
  indents.push(parent + start)
  return content.slice(start)
}

function tableCells(line: string): string[] | undefined {
  const trimmed = line.trim()
  if (!trimmed.includes("|")) return undefined
  // GFM splits unescaped pipes even inside code spans.
  const body = trimmed.replace(/^\|/, "")
  const cells: string[] = []
  let current = ""
  let escaped = false
  for (const character of body) {
    if (escaped) {
      current += character
      escaped = false
    } else if (character === "\\") {
      current += character
      escaped = true
    } else if (character === "|") {
      cells.push(current)
      current = ""
    } else current += character
  }
  if (current) cells.push(current)
  return cells
}

function isDivider(line: string): boolean {
  const cells = tableCells(line)
  return Boolean(cells?.length && cells.every((cell) => TABLE_DIVIDER_CELL.test(cell)))
}

function inlineRanges(source: string): Range[] {
  const ranges: Range[] = []
  const runs = [...source.matchAll(/`+/g)]
  for (let index = 0; index < runs.length; index += 1) {
    const opening = runs[index]
    if (!opening || opening.index === undefined) continue
    let slashes = 0
    for (let before = opening.index - 1; before >= 0 && source[before] === "\\"; before -= 1) slashes += 1
    if (slashes % 2) continue
    const end = runs.findIndex((run, position) => position > index && run[0].length === opening[0].length && !/\n[ \t]*\n/.test(source.slice(opening.index, run.index)))
    const closing = runs[end]
    if (closing?.index !== undefined) {
      ranges.push({ start: opening.index, end: closing.index + closing[0].length })
      index = end
    }
  }
  return ranges
}

export type InlineLink = Range & { targetStart: number; targetEnd: number; target: string; image: boolean }

export function inlineLinks(source: string): InlineLink[] {
  const links: InlineLink[] = []
  let previousEnd = 0
  for (const match of source.matchAll(/\[/g)) {
    const bracket = match.index
    if (bracket === undefined || bracket < previousEnd || source[bracket - 1] === "\\") continue
    const image = source[bracket - 1] === "!"
    const start = image ? bracket - 1 : bracket
    let labelEnd = bracket + 1
    let labelDepth = 1
    for (; labelEnd < source.length; labelEnd += 1) {
      if (source[labelEnd] === "\\") { labelEnd += 1; continue }
      if (source[labelEnd] === "[") labelDepth += 1
      if (source[labelEnd] === "]") labelDepth -= 1
      if (labelDepth === 0) break
    }
    if (source[labelEnd + 1] !== "(") continue
    let cursor = labelEnd + 2
    while (/[ \t]/.test(source[cursor] ?? "")) cursor += 1
    const angle = source[cursor] === "<"
    if (angle) cursor += 1
    const targetStart = cursor
    let depth = 0
    while (cursor < source.length) {
      const character = source[cursor]
      if (character === "\\" && cursor + 1 < source.length) { cursor += 2; continue }
      if (angle ? character === ">" : depth === 0 && /[\s)]/.test(character ?? "")) break
      if (!angle && character === "(") depth += 1
      if (!angle && character === ")") depth -= 1
      if (character === "\n") break
      cursor += 1
    }
    const targetEnd = cursor
    if (angle && source[cursor++] !== ">") continue
    while (/[ \t]/.test(source[cursor] ?? "")) cursor += 1
    if (source[cursor] === '"' || source[cursor] === "'" || source[cursor] === "(") {
      const openingTitle = source[cursor++]
      const quote = openingTitle === "(" ? ")" : openingTitle
      while (cursor < source.length && source[cursor] !== quote && source[cursor] !== "\n") cursor += source[cursor] === "\\" ? 2 : 1
      if (source[cursor++] !== quote) continue
      while (/[ \t]/.test(source[cursor] ?? "")) cursor += 1
    }
    if (source[cursor] !== ")") continue
    links.push({ start, end: cursor + 1, targetStart, targetEnd, target: source.slice(targetStart, targetEnd), image })
    previousEnd = cursor + 1
  }
  return links
}

export function normalizeHeadingTitle(title: string): string {
  return title.replace(/!?\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|~~|\*|_|`+)(.*?)\1/g, "$2").trim()
}

export function parseMarkdownRegions(source: string): MarkdownRegions {
  const lines = source.split(/\n/)
  const offsets = lineOffsets(source)
  const chars = source.split("")
  const linkChars = source.split("")
  const blocked = new Array<boolean>(lines.length).fill(false)
  const headings: Heading[] = []
  const tables: Table[] = []
  const fences: MarkdownRegions["fences"] = []
  let unclosedFence: MarkdownRegions["unclosedFence"]
  let unclosedFrontmatter: MarkdownRegions["unclosedFrontmatter"]
  let generatedReason: string | undefined
  const protect = (start: number, end: number): void => {
    maskRange(chars, start, end)
    maskRange(linkChars, start, end)
  }
  const protectLine = (line: number): void => {
    blocked[line] = true
    const offset = offsets[line] ?? 0
    protect(offset, lineEnd(source, offset))
  }

  let index = 0
  const firstMetadata = lines.slice(1).find((line) => line.trim() && !/^\s*#/.test(line)) ?? ""
  const hasMetadata = /^(?:[\w.-]+|"[^"]+"|'[^']+'):(?:\s|$)/.test(firstMetadata) || FRONTMATTER.test(firstMetadata)
  if (lines[0]?.replace(/^\uFEFF/, "").replace(/\r$/, "") === "---" && hasMetadata) {
    let end = 1
    while (end < lines.length && !FRONTMATTER.test((lines[end] ?? "").replace(/\r$/, ""))) end += 1
    for (let line = 0; line <= Math.min(end, lines.length - 1); line += 1) protectLine(line)
    if (end === lines.length) unclosedFrontmatter = { line: 1, text: lines[0] ?? "" }
    if (lines.slice(1, end).some((line) => /^generated:\s*true\s*$/i.test(line))) generatedReason = "generated frontmatter flag"
    index = end + 1
  }

  const codeSpans = inlineRanges(source)
  const listIndents: number[] = []
  let inComment = false
  let headerCommentStart: number | undefined
  let quoteContinuation = false
  for (; index < lines.length; index += 1) {
    const line = (lines[index] ?? "").replace(/\r$/, "")
    const offset = offsets[index] ?? 0
    const content = inComment ? line : listContent(expandIndent(line), listIndents)
    const opening = !inComment && content.match(FENCE)
    if (opening && !(opening[1]?.startsWith("`") && (opening[2] ?? "").includes("`"))) {
      quoteContinuation = false
      const marker = opening[1] ?? ""
      const info = (opening[2] ?? "").trim()
      fences.push({ line: index + 1, info, text: line })
      const openingLine = index
      protectLine(index)
      let closed = false
      const indent = listIndents.at(-1) ?? 0
      for (let next = index + 1; next < lines.length; next += 1) {
        const nested = expandIndent((lines[next] ?? "").replace(/\r$/, ""))
        if (nested.trim() && nested.search(/\S/) < indent) {
          index = next - 1
          closed = true
          break
        }
        protectLine(next)
        const candidate = nested.slice(indent).match(FENCE)
        const closingMarker = candidate?.[1]
        if (closingMarker && closingMarker[0] === marker[0] && closingMarker.length >= marker.length && !(candidate?.[2] ?? "").trim()) {
          index = next
          closed = true
          break
        }
      }
      if (!closed) { unclosedFence = { line: openingLine + 1, text: line }; break }
      continue
    }
    if (!inComment && (QUOTE.test(content) || quoteContinuation && line.trim() && !LIST_MARKER.test(line.trimStart()) && !HEADING.test(content))) {
      protectLine(index)
      quoteContinuation = true
      continue
    }
    quoteContinuation = false
    if (!inComment && (INDENTED_CODE.test(content) || /^\s*(?:\$|%)\s+\S/.test(line) || /^(?:git|bun|node|npm|pnpm|yarn|curl|docker|kubectl)\s+\S/.test(line))) {
      protectLine(index)
      continue
    }
    let cursor = 0
    while (cursor < line.length) {
      const start = inComment ? cursor : line.indexOf("<!--", cursor)
      if (start === -1) break
      if (!inComment && codeSpans.some((range) => range.start <= offset + start && range.end > offset + start)) { cursor = start + 4; continue }
      if (!inComment && index < GENERATED_HEADER_LINES && !line.slice(0, start).trim()) headerCommentStart = offset + start + 4
      const end = line.indexOf("-->", start + (inComment ? 0 : 4))
      const last = end === -1 ? line.length : end + 3
      if (end !== -1 && headerCommentStart !== undefined) {
        // Only a standalone file notice can suppress checks on the rest of the document.
        if (!line.slice(last).trim() && isGeneratedNotice(source.slice(headerCommentStart, offset + end))) {
          generatedReason = "generated document comment"
        }
        headerCommentStart = undefined
      }
      protect(offset + start, offset + last)
      inComment = end === -1
      cursor = last
    }
    if (REFERENCE_DEFINITION.test(line)) maskRange(chars, offset, offset + line.length)
  }

  const headingLines = linkChars.join("").split("\n")
  // Inline code can cross line breaks. Matching runs must have exactly the same length.
  for (const range of inlineRanges(linkChars.join(""))) protect(range.start, range.end)
  const structuralLines = linkChars.join("").split("\n")
  for (let line = 1; line < lines.length; line += 1) {
    if (blocked[line] || blocked[line - 1] || !isDivider(structuralLines[line] ?? "")) continue
    const header = tableCells(headingLines[line - 1] ?? "")
    const divider = tableCells(structuralLines[line] ?? "")
    if (!header || header.length !== divider?.length) continue
    const extraCells: Table["extraCells"] = []
    let end = line + 1
    while (end < lines.length && !blocked[end]) {
      const row = headingLines[end] ?? ""
      if (!row.trim() || HEADING.test(row) || LIST_MARKER.test(row) || THEMATIC_BREAK.test(row)) break
      const cells = tableCells(row) ?? [row]
      const extra = cells.slice(header.length).map((cell) => cell.trim()).filter(Boolean)
      if (extra.length) extraCells.push({ offset: offsets[end] ?? 0, text: extra.join(" | ") })
      end += 1
    }
    for (let tableLine = line - 1; tableLine < end; tableLine += 1) {
      const offset = offsets[tableLine] ?? 0
      maskRange(chars, offset, lineEnd(source, offset))
      blocked[tableLine] = true
    }
    tables.push({ line, columns: header.length, rows: end - line - 1, text: lines[line - 1] ?? "", extraCells })
    line = end - 1
  }

  for (let line = 0; line < lines.length; line += 1) {
    if (blocked[line]) continue
    const text = (structuralLines[line] ?? "").replace(/\r$/, "")
    const match = text.match(HEADING)
    const start = offsets[line] ?? 0
    if (match?.[1] && match[2]) {
      headings.push({ line: line + 1, depth: match[1].length, title: normalizeHeadingTitle((headingLines[line] ?? "").match(HEADING)?.[2] ?? match[2]), start, end: start + text.length })
    } else if (line > 0 && !blocked[line - 1] && /^ {0,3}(?:=+|-+)\s*$/.test(text) && headingLines[line - 1]?.trim() && !/^\s*(?:[-+*]|\d+[.)])\s/.test(structuralLines[line - 1] ?? "")) {
      const title = headingLines[line - 1]?.trim() ?? ""
      if (!headings.some((heading) => heading.line === line)) headings.push({ line, depth: text.trim()[0] === "=" ? 1 : 2, title, start: offsets[line - 1] ?? 0, end: start + text.length })
    }
  }

  const linkSource = linkChars.join("")
  for (const link of inlineLinks(linkSource)) {
    maskRange(chars, link.image ? link.start : link.targetStart, link.image ? link.end : link.end - 1)
  }
  for (const match of linkSource.matchAll(CITATION)) if (match.index !== undefined) maskRange(chars, match.index, match.index + match[0].length)
  for (const pattern of [PATH_OR_COMMAND, /https?:\/\/[^\s<>]+/g, /\b[\w.-]+\.(?:md|markdown|json|ya?ml|[cm]?[jt]sx?|sh|txt|toml|png|svg)\b/g]) {
    for (const match of linkSource.matchAll(pattern)) if (match.index !== undefined) maskRange(chars, match.index, match.index + match[0].length)
  }
  for (const match of chars.join("").matchAll(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|“[^”\n]*”|‘[^’\n]*’/g)) {
    const start = match.index
    if (start === undefined) continue
    if (match[0][0] === "'" && /[\p{L}\p{N}]/u.test(source[start - 1] ?? "")) continue
    protect(start, start + match[0].length)
  }
  return { prose: chars.join(""), linkSource: linkChars.join(""), headings, tables, fences,
    ...(unclosedFence ? { unclosedFence } : {}),
    ...(unclosedFrontmatter ? { unclosedFrontmatter } : {}),
    ...(generatedReason ? { generatedReason } : {}),
  }
}

export function locationReader(source: string): (offset: number) => { line: number; column: number } {
  const offsets = lineOffsets(source)
  return (offset) => {
    let low = 0
    let high = offsets.length
    while (low + 1 < high) {
      const middle = Math.floor((low + high) / 2)
      if ((offsets[middle] ?? 0) <= offset) low = middle
      else high = middle
    }
    return { line: low + 1, column: offset - (offsets[low] ?? 0) + 1 }
  }
}

export function protectedSectionLines(headings: readonly Heading[], lines: number, titles: readonly string[]): Set<number> {
  const wanted = new Set(titles.map((title) => title.trim().toLowerCase()))
  const excluded = new Set<number>()
  for (const [index, heading] of headings.entries()) {
    if (!wanted.has(heading.title.trim().toLowerCase())) continue
    let end = lines
    for (const later of headings.slice(index + 1)) {
      if (later.depth <= heading.depth) {
        end = later.line - 1
        break
      }
    }
    for (let line = heading.line; line <= end; line += 1) excluded.add(line)
  }
  return excluded
}
