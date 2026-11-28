// One-off maintenance script: merge alias tags (see TAG_ALIASES in js/logic/tags.js) in every question file.
// Usage: node scripts/normalize-tags.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeTags } from '../js/logic/tags.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const dry = process.argv.includes('--dry');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

let changedQuestions = 0;
for (const file of manifest.files) {
  const path = join(root, file);
  const list = JSON.parse(readFileSync(path, 'utf8'));
  let changed = false;
  for (const q of list) {
    const next = normalizeTags(q.tags ?? []);
    if (JSON.stringify(next) !== JSON.stringify(q.tags)) {
      q.tags = next;
      changed = true;
      changedQuestions++;
    }
  }
  if (changed && !dry) writeFileSync(path, JSON.stringify(list, null, 2) + '\n');
}

if (changedQuestions && !dry) {
  manifest.dataVersion = (manifest.dataVersion ?? 0) + 1;
  writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(`${dry ? '(dry run) ' : ''}${changedQuestions} question(s) had alias tags`);
