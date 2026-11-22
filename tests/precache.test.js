import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPrecacheSource } from '../scripts/build-precache.mjs';

test('sw-manifest.js is up to date with the shell files (run: npm run build:sw)', () => {
  const onDisk = readFileSync(new URL('../sw-manifest.js', import.meta.url), 'utf8');
  assert.equal(onDisk, buildPrecacheSource());
});

test('precache list covers every shell file the app needs offline', () => {
  const src = buildPrecacheSource();
  for (const f of ['index.html', 'manifest.webmanifest', 'css/app.css', 'js/main.js', 'js/ui/home.js', 'icons/icon-192.png']) {
    assert.ok(src.includes(`"${f}"`), `${f} missing from precache`);
  }
  assert.ok(!src.includes('.DS_Store'));
});
