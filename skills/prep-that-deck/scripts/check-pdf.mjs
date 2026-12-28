#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const previewSize = 320;
const timeout = 30000;
const normalize = text => text.normalize('NFC').trim().replace(/\s+/g, ' ');

function phraseMatcher(raw) {
  // Keep row breaks distinct from thousands separators until number boundaries are known.
  const lines = raw.split(/[\r\n\t]+/).map(normalize).filter(Boolean).join('\n');
  const text = lines.replaceAll('\n', ' ');
  // A phrase may span numbers, but neither edge may split a signed or grouped value.
  const numbers = /(?:[+−-] ?)?(?:\p{Nd}+(?:[.,'’]\p{Nd}+| \p{Nd}{3}(?!\p{Nd}))*|\.\p{Nd}+)/gu;
  const interior = new Uint8Array(text.length);
  for (const match of lines.matchAll(numbers)) {
    interior.fill(1, match.index + 1, match.index + match[0].length);
  }
  return phrase => {
    const needle = normalize(phrase);
    for (let start = text.indexOf(needle); start >= 0; start = text.indexOf(needle, start + 1)) {
      if (!interior[start] && !interior[start + needle.length]) return true;
    }
    return false;
  };
}

function run(tool, args) {
  const result = spawnSync(tool, args, { timeout, env: { ...process.env, LC_ALL: 'C' } });
  if (result.error || result.status !== 0) {
    throw new Error(`${tool} failed (${result.error?.code ?? result.status ?? result.signal}).`);
  }
  return result.stdout;
}

function readExpectations(path) {
  let pages;
  try {
    pages = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new TypeError('Cannot read expectations as JSON.');
  }
  if (!Array.isArray(pages) || !pages.length) throw new TypeError('Expected a nonempty array of pages.');
  for (const [index, page] of pages.entries()) {
    if (!page || typeof page !== 'object' || Array.isArray(page)) throw new TypeError(`Invalid page ${index + 1}.`);
    for (const [key, values] of Object.entries(page)) {
      if (!['text', 'fonts'].includes(key) || !Array.isArray(values) ||
          !values.every(value => typeof value === 'string' && value.trim())) {
        throw new TypeError(`Page ${index + 1}: expected text or fonts containing nonempty strings.`);
      }
    }
  }
  return pages;
}

function uniformPage(preview) {
  // pdftoppm writes a P6 header followed by raw RGB triples.
  const header = preview.toString('ascii', 0, 64).match(/^P6\s+(\d+)\s+(\d+)\s+255\s/);
  if (!header || preview.length !== header[0].length + Number(header[1]) * Number(header[2]) * 3) {
    throw new Error('Unexpected pdftoppm raster format.');
  }
  const pixels = preview.subarray(header[0].length);
  return pixels.every((value, index) => value === pixels[index % 3]);
}

function checkPdf(file, expected) {
  const info = run('pdfinfo', [file]).toString();
  const pages = Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);
  if (!Number.isSafeInteger(pages) || pages < 1) throw new Error('Cannot determine PDF page count.');
  const issues = [];
  const checks = [];
  if (expected && pages !== expected.length) issues.push({ type: 'page-count', expected: expected.length, actual: pages });
  for (let page = 1; page <= pages; page++) {
    const range = ['-f', String(page), '-l', String(page)];
    const preview = run('pdftoppm', [...range, '-singlefile', '-scale-to', String(previewSize), file]);
    if (uniformPage(preview)) issues.push({ page, type: 'blank-page' });
    const { text = [], fonts = [] } = expected?.[page - 1] ?? {};
    if (text.length) {
      // Physical layout can interleave columns. Reading order can reorder short labels.
      const extract = options => run('pdftotext', [...range, '-enc', 'UTF-8', ...options, file, '-']).toString();
      const reading = phraseMatcher(extract([]));
      const missing = text.filter(phrase => !reading(phrase));
      if (missing.length) {
        const layout = phraseMatcher(extract(['-layout']));
        for (const phrase of missing) {
          if (!layout(phrase)) issues.push({ page, type: 'missing-text', phrase });
        }
      }
    }
    if (fonts.length) {
      const rows = run('pdffonts', [...range, file]).toString().trimEnd().split('\n').slice(2);
      const embedded = rows.filter(row => /\s+yes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.test(row))
        .map(row => row.split(/\s+/)[0].replace(/^[A-Z]{6}\+/, ''));
      for (const font of fonts) {
        if (!embedded.includes(font)) issues.push({ page, type: 'missing-embedded-font', font, embedded });
      }
    }
    checks.push({ page, raster: true, phrases: text.length, fonts: fonts.length });
  }
  return {
    warning: 'Inspect each rendered page for missing backgrounds, low contrast and covered text. Extraction can include invisible words.',
    ok: !issues.length,
    pages,
    checks,
    issues,
    unverified: ['print-backgrounds', 'visual-readability', 'per-glyph-fonts'],
  };
}

try {
  const args = process.argv.slice(2);
  const redact = args[0] === '--redact';
  const [input, requirements, extra] = redact ? args.slice(1) : args;
  if (!input || extra !== undefined) throw new TypeError('Usage: node check-pdf.mjs [--redact] deck.pdf [expectations.json]');
  const report = checkPdf(resolve(input), requirements === undefined ? undefined : readExpectations(requirements));
  if (redact) {
    report.issues = report.issues.map(({ page, type }) => ({ page, type }));
  }
  console.log(JSON.stringify(report));
  process.exitCode = report.ok ? 0 : 1;
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: error.message }));
  process.exitCode = 2;
}
