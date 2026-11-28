// Import a Quizlet export (one `term<TAB>definition` per line) into data/vocab.json.
// Only the term and the meaning are kept: everything after the first "  ·  " (phonetics, part of speech) is dropped.
// Re-importing keeps the ids of known terms (matched case-insensitively) so learning progress is not lost.
// Usage: node scripts/import-vocab.mjs <quizlet-export.txt> [--dry]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeText, validateVocab } from '../js/vocab/validate.js';

const SEPARATOR = /\s+·\s+/;

export function parseQuizletExport(text) {
  const words = [];
  const skipped = [];
  const seen = new Set();
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const line = i + 1;
    const tab = raw.indexOf('\t');
    if (tab < 0) { skipped.push({ line, reason: 'no tab separator' }); return; }
    const term = raw.slice(0, tab).trim();
    const meaning = raw.slice(tab + 1).split(SEPARATOR)[0].trim();
    if (!term || !meaning) { skipped.push({ line, reason: 'empty term or meaning' }); return; }
    const key = normalizeText(term);
    if (seen.has(key)) { skipped.push({ line, reason: `duplicate term "${term}"` }); return; }
    seen.add(key);
    words.push({ term, meaning });
  });
  return { words, skipped };
}

const idNumber = (id) => Number(String(id).split('-').pop()) || 0;
const makeId = (n) => `vocab-${String(n).padStart(4, '0')}`;

export function mergeVocab(existing, parsed) {
  const known = new Map(existing.map((w) => [normalizeText(w.term), w]));
  let next = existing.reduce((max, w) => Math.max(max, idNumber(w.id)), 0);
  const words = [];
  let added = 0, updated = 0, unchanged = 0;
  const kept = new Set();
  for (const p of parsed) {
    const key = normalizeText(p.term);
    const old = known.get(key);
    if (old) {
      kept.add(key);
      if (old.meaning === p.meaning) unchanged++; else updated++;
      words.push({ id: old.id, term: p.term, meaning: p.meaning });
    } else {
      added++;
      words.push({ id: makeId(++next), term: p.term, meaning: p.meaning });
    }
  }
  const removed = existing.filter((w) => !kept.has(normalizeText(w.term))).length;
  return { words, added, updated, removed, unchanged };
}

export function serializeVocab(dataVersion, words) {
  const rows = words.map((w) => `    ${JSON.stringify({ id: w.id, term: w.term, meaning: w.meaning })}`);
  return `{\n  "dataVersion": ${dataVersion},\n  "words": [\n${rows.join(',\n')}\n  ]\n}\n`;
}

function main() {
  const [file, flag] = process.argv.slice(2);
  if (!file) {
    console.error('Usage: node scripts/import-vocab.mjs <quizlet-export.txt> [--dry]');
    process.exit(2);
  }
  const dry = flag === '--dry';
  const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
  const vocabPath = join(dataDir, 'vocab.json');
  const manifestPath = join(dataDir, 'manifest.json');

  const { words: parsed, skipped } = parseQuizletExport(readFileSync(file, 'utf8'));
  const prev = existsSync(vocabPath) ? JSON.parse(readFileSync(vocabPath, 'utf8')) : { dataVersion: 0, words: [] };
  const merged = mergeVocab(prev.words ?? [], parsed);

  const errs = validateVocab(merged.words);
  if (errs.length) {
    console.error(errs.join('\n'));
    process.exit(1);
  }
  console.log(`${parsed.length} words read, ${skipped.length} line(s) skipped`);
  for (const s of skipped) console.log(`  skipped line ${s.line}: ${s.reason}`);
  console.log(`added ${merged.added}, updated ${merged.updated}, unchanged ${merged.unchanged}, removed ${merged.removed}`);
  if (dry) { console.log('(dry run, nothing written)'); return; }

  const changed = merged.added + merged.updated + merged.removed > 0 || !existsSync(vocabPath);
  const version = changed ? (prev.dataVersion ?? 0) + 1 : prev.dataVersion;
  writeFileSync(vocabPath, serializeVocab(version, merged.words));
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.vocab !== 'vocab.json' || changed) {
    manifest.vocab = 'vocab.json';
    if (changed) manifest.dataVersion = (manifest.dataVersion ?? 0) + 1;
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  }
  console.log(`wrote ${vocabPath} (${merged.words.length} words, dataVersion ${version})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
