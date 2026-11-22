import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBank } from '../js/logic/validate.js';

const here = dirname(fileURLToPath(import.meta.url));

export function loadFromDisk(root = join(here, '..', 'data')) {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  const files = {};
  for (const f of manifest.files) files[f] = JSON.parse(readFileSync(join(root, f), 'utf8'));
  return { manifest, files };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { manifest, files } = loadFromDisk();
  const errs = validateBank(files, manifest);
  if (errs.length) {
    console.error(errs.join('\n'));
    process.exit(1);
  }
  console.log(`OK: ${Object.values(files).flat().length} questions valid`);
}
