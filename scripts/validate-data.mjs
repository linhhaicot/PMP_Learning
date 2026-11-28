import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBank } from '../js/logic/validate.js';
import { validateVocab } from '../js/vocab/validate.js';

const here = dirname(fileURLToPath(import.meta.url));

export function loadFromDisk(root = join(here, '..', 'data')) {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  const files = {};
  for (const f of manifest.files) files[f] = JSON.parse(readFileSync(join(root, f), 'utf8'));
  return { manifest, files };
}

// Returns the vocabulary words listed by the manifest, or null when the manifest has no vocab entry.
export function loadVocabFromDisk(root = join(here, '..', 'data')) {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  if (!manifest.vocab) return null;
  return JSON.parse(readFileSync(join(root, manifest.vocab), 'utf8')).words;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { manifest, files } = loadFromDisk();
  const errs = validateBank(files, manifest);
  const vocab = loadVocabFromDisk();
  if (vocab) errs.push(...validateVocab(vocab).map((e) => `vocab: ${e}`));
  if (errs.length) {
    console.error(errs.join('\n'));
    process.exit(1);
  }
  console.log(`OK: ${Object.values(files).flat().length} questions valid${vocab ? `, ${vocab.length} vocabulary words valid` : ''}`);
}
