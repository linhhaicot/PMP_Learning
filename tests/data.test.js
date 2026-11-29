import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFromDisk, loadVocabFromDisk, loadLinksFromDisk } from '../scripts/validate-data.mjs';
import { validateVocab } from '../js/vocab/validate.js';
import { validateBank } from '../js/logic/validate.js';

test('question bank in data/ is valid and matches manifest.json', () => {
  const { manifest, files } = loadFromDisk();
  assert.deepEqual(validateBank(files, manifest), []);
});

import { TAG_ALIASES } from '../js/logic/tags.js';

test('question tags are canonical (no alias tags left in data/)', () => {
  const { files } = loadFromDisk();
  const leftovers = new Set();
  for (const list of Object.values(files)) {
    for (const q of list) for (const t of q.tags) if (TAG_ALIASES[t]) leftovers.add(t);
  }
  assert.deepEqual([...leftovers], []);
});

test('data/vocab.json exists, is listed in the manifest and is valid', () => {
  const words = loadVocabFromDisk();
  assert.ok(Array.isArray(words) && words.length > 0, 'manifest.vocab must point to a non-empty vocab file');
  assert.deepEqual(validateVocab(words), []);
  for (const w of words) assert.deepEqual(Object.keys(w).sort(), ['id', 'meaning', 'term']);
});

import { validateLinks } from '../js/vocab/links.js';

test('shipped vocab links are valid and cover most words', () => {
  const links = loadLinksFromDisk();
  const words = loadVocabFromDisk();
  const { files } = loadFromDisk();
  const qIds = Object.values(files).flat().map((q) => q.id);
  assert.deepEqual(validateLinks(links, words.map((w) => w.id), qIds), []);
  assert.ok(Object.keys(links.words).length > words.length * 0.7);
});
