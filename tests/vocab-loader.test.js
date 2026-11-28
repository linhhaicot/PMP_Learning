import test from 'node:test';
import assert from 'node:assert/strict';
import { loadVocab } from '../js/data/loader.js';

// files: url -> JSON text (may be invalid). Missing url -> 404.
const fakeFetch = (files) => async (url) => {
  if (!(url in files)) return { ok: false, status: 404 };
  return { ok: true, status: 200, json: async () => JSON.parse(files[url]) };
};
const word = (id, term, meaning = 'nghĩa ' + term) => ({ id, term, meaning });
const manifest = (extra = {}) => JSON.stringify({ dataVersion: 1, files: [], vocab: 'vocab.json', ...extra });

test('loads the words listed in the vocab file', async () => {
  const f = fakeFetch({
    'data/manifest.json': manifest(),
    'data/vocab.json': JSON.stringify({ dataVersion: 3, words: [word('v1', 'a'), word('v2', 'b')] }),
  });
  const r = await loadVocab(f);
  assert.deepEqual(r.words.map((w) => w.id), ['v1', 'v2']);
  assert.equal(r.dataVersion, 3);
  assert.deepEqual(r.warnings, []);
});

test('a manifest without a vocab entry means no vocabulary and no warning', async () => {
  const f = fakeFetch({ 'data/manifest.json': JSON.stringify({ dataVersion: 1, files: [] }) });
  const r = await loadVocab(f);
  assert.deepEqual(r.words, []);
  assert.deepEqual(r.warnings, []);
});

test('never throws: an unreachable manifest or vocab file becomes a warning', async () => {
  const noManifest = await loadVocab(fakeFetch({}));
  assert.deepEqual(noManifest.words, []);
  assert.match(noManifest.warnings.join(), /vocabulary/i);

  const missingFile = await loadVocab(fakeFetch({ 'data/manifest.json': manifest() }));
  assert.deepEqual(missingFile.words, []);
  assert.match(missingFile.warnings.join(), /vocab\.json/);

  const corrupt = await loadVocab(fakeFetch({ 'data/manifest.json': manifest(), 'data/vocab.json': '{nope' }));
  assert.deepEqual(corrupt.words, []);
  assert.match(corrupt.warnings.join(), /vocab\.json/);
});

test('skips invalid words, duplicate ids and duplicate terms but keeps the rest', async () => {
  const f = fakeFetch({
    'data/manifest.json': manifest(),
    'data/vocab.json': JSON.stringify({
      words: [word('v1', 'a'), { id: 'v2', term: 'b' }, word('v1', 'c'), word('v3', 'A'), word('v4', 'd')],
    }),
  });
  const r = await loadVocab(f);
  assert.deepEqual(r.words.map((w) => w.id), ['v1', 'v4']);
  assert.equal(r.warnings.length, 3);
});

test('a vocab file whose words field is not an array is skipped with a warning', async () => {
  const f = fakeFetch({ 'data/manifest.json': manifest(), 'data/vocab.json': JSON.stringify({ words: 'x' }) });
  const r = await loadVocab(f);
  assert.deepEqual(r.words, []);
  assert.equal(r.warnings.length, 1);
});
