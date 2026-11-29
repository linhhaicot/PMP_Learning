// Generates data/vocab-links.json (word -> domains/tags/example questions, plus question patterns).
// Usage: node scripts/build-vocab-links.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLinks } from '../js/vocab/links.js';
import { PATTERNS } from '../js/vocab/patterns.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const dry = process.argv.includes('--dry');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const questions = manifest.files.flatMap((f) => JSON.parse(readFileSync(join(root, f), 'utf8')));
const words = JSON.parse(readFileSync(join(root, manifest.vocab), 'utf8')).words;

const links = buildLinks(words, questions, PATTERNS);
const linked = Object.keys(links.words).length;
console.log(`${linked}/${words.length} words linked; patterns: ${links.patterns.map((p) => `${p.id}=${p.questionIds.length}`).join(' ')}`);
if (!dry) {
  writeFileSync(join(root, 'vocab-links.json'), JSON.stringify(links, null, 1) + '\n');
  if (manifest.vocabLinks !== 'vocab-links.json') {
    manifest.vocabLinks = 'vocab-links.json';
    manifest.dataVersion = (manifest.dataVersion ?? 0) + 1;
    writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  }
}
