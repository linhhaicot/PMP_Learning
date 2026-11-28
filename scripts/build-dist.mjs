// Assemble dist/: only the files the published site needs (no sources, tests, docs or tooling).
// Usage: node scripts/build-dist.mjs [outDir]   (default: dist)
import { readdirSync, statSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'sw-manifest.js', '.nojekyll'];
const DIRS = ['css', 'js', 'icons', 'data'];

function walk(dir) {
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .flatMap((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
}

export function listDistFiles(root) {
  const files = [...ROOT_FILES];
  for (const d of DIRS) {
    for (const p of walk(join(root, d))) files.push(p.slice(root.length).replace(/^[\\/]+/, '').split('\\').join('/'));
  }
  return files.sort();
}

export function buildDist(root, outDir) {
  rmSync(outDir, { recursive: true, force: true });
  const files = listDistFiles(root);
  for (const f of files) {
    const target = join(outDir, f);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(root, f), target);
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const out = join(root, process.argv[2] ?? 'dist');
  const files = buildDist(root, out);
  console.log(`built ${files.length} files into ${out}`);
}
