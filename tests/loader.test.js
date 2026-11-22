import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBank } from '../js/data/loader.js';

const goodQ = (id, domain = 'risk') => ({
  id, domain, tags: [], question: 'Q', question_vi: 'Q', pmi_reasoning: 'r',
  options: [
    { key: 'A', text: 'a', text_vi: 'a', why: 'w' },
    { key: 'B', text: 'b', text_vi: 'b', why: 'w' },
  ],
  answer: 'A',
});

// files: url -> string (JSON text, may be invalid). Missing url -> 404.
const fakeFetch = (files) => async (url) => {
  if (!(url in files)) return { ok: false, status: 404 };
  return { ok: true, status: 200, json: async () => JSON.parse(files[url]) };
};

test('loads all files listed in the manifest', async () => {
  const f = fakeFetch({
    'data/manifest.json': JSON.stringify({ dataVersion: 7, files: ['questions/risk.json', 'questions/scope.json'] }),
    'data/questions/risk.json': JSON.stringify([goodQ('r1')]),
    'data/questions/scope.json': JSON.stringify([goodQ('s1', 'scope')]),
  });
  const r = await loadBank(f);
  assert.equal(r.questions.length, 2);
  assert.equal(r.dataVersion, 7);
  assert.deepEqual(r.warnings, []);
});

test('skips a missing or corrupt file with a warning naming the file', async () => {
  const f = fakeFetch({
    'data/manifest.json': JSON.stringify({ dataVersion: 1, files: ['questions/risk.json', 'questions/scope.json', 'questions/gone.json'] }),
    'data/questions/risk.json': JSON.stringify([goodQ('r1')]),
    'data/questions/scope.json': '{not json',
  });
  const r = await loadBank(f);
  assert.equal(r.questions.length, 1);
  assert.equal(r.warnings.length, 2);
  assert.match(r.warnings.join('\n'), /questions\/scope\.json/);
  assert.match(r.warnings.join('\n'), /questions\/gone\.json/);
});

test('skips invalid questions and duplicate ids but keeps the rest', async () => {
  const bad = { ...goodQ('bad'), answer: 'Z' };
  const f = fakeFetch({
    'data/manifest.json': JSON.stringify({ dataVersion: 1, files: ['questions/risk.json'] }),
    'data/questions/risk.json': JSON.stringify([goodQ('r1'), bad, goodQ('r1')]),
  });
  const r = await loadBank(f);
  assert.deepEqual(r.questions.map((q) => q.id), ['r1']);
  assert.equal(r.warnings.length, 2);
});

test('throws MANIFEST_UNAVAILABLE when the manifest cannot be fetched', async () => {
  await assert.rejects(loadBank(fakeFetch({})), /MANIFEST_UNAVAILABLE/);
});

test('preserves manifest order and warnings with parallel fetching', async () => {
  const slow = (files, delays) => async (url) => {
    await new Promise((r) => setTimeout(r, delays[url] ?? 0));
    return fakeFetch(files)(url);
  };
  const files = {
    'data/manifest.json': JSON.stringify({ dataVersion: 1, files: ['a.json', 'missing.json', 'b.json'] }),
    'data/a.json': JSON.stringify([goodQ('x1'), goodQ('dup')]),
    'data/b.json': JSON.stringify([goodQ('dup'), goodQ('x2')]),
  };
  const r = await loadBank(slow(files, { 'data/a.json': 30, 'data/b.json': 0 }));
  assert.deepEqual(r.questions.map((q) => q.id), ['x1', 'dup', 'x2']);
  assert.deepEqual(r.warnings, ['Skipped missing.json: HTTP 404', 'Skipped duplicate id dup in b.json']);
});
