import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listDistFiles, buildDist } from '../scripts/build-dist.mjs';

const root = new URL('..', import.meta.url).pathname;

function precachedFiles() {
  const src = readFileSync(join(root, 'sw-manifest.js'), 'utf8');
  const json = src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1);
  return JSON.parse(json).files.filter((f) => f !== './');
}

test('the site build contains every file the service worker precaches', () => {
  const files = new Set(listDistFiles(root));
  for (const f of precachedFiles()) assert.ok(files.has(f), `${f} missing from the build`);
});

test('the site build contains the app entry points and all data files', () => {
  const files = new Set(listDistFiles(root));
  for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'sw-manifest.js', 'data/manifest.json', 'data/vocab.json']) {
    assert.ok(files.has(f), `${f} missing from the build`);
  }
  assert.ok([...files].some((f) => f.startsWith('data/questions/')));
});

test('the site build leaves out sources, tests, docs and tooling', () => {
  const files = listDistFiles(root);
  const forbidden = ['tests/', 'docs/', 'scripts/', '.github/', '.claude/', 'node_modules/', 'dist/', 'scratch/', 'notes/', 'resources/'];
  for (const f of files) {
    for (const prefix of forbidden) assert.ok(!f.startsWith(prefix), `${f} must not be published`);
  }
  for (const f of ['package.json', 'README.md', 'CLAUDE.md', '.gitignore']) assert.ok(!files.includes(f), `${f} must not be published`);
});

test('buildDist copies the files byte for byte into a fresh folder and replaces old output', () => {
  const out = mkdtempSync(join(tmpdir(), 'pmp-dist-'));
  try {
    const first = buildDist(root, out);
    assert.deepEqual(first, listDistFiles(root));
    for (const f of first) {
      assert.deepEqual(readFileSync(join(out, f)), readFileSync(join(root, f)), `${f} differs`);
    }
    buildDist(root, out); // building again must not fail or leave stale files
    assert.ok(existsSync(join(out, 'index.html')));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
