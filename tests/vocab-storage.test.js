import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStorage } from '../js/storage/memory.js';
import { buildExport, parseImport, EXPORT_APP, EXPORT_VERSION } from '../js/logic/exportImport.js';

const prog = (level = 1) => ({ level, correct: 2, wrong: 1, lastSeen: 100 });

test('vocab progress starts empty and putVocabProgress merges by word id', async () => {
  const s = createMemoryStorage();
  assert.deepEqual(await s.getVocabProgress(), {});
  await s.putVocabProgress({ a: prog(1), b: prog(2) });
  await s.putVocabProgress({ b: prog(3) });
  assert.deepEqual(await s.getVocabProgress(), { a: prog(1), b: prog(3) });
});

test('stored vocab progress is isolated from caller mutation', async () => {
  const s = createMemoryStorage();
  const input = { a: prog(1) };
  await s.putVocabProgress(input);
  input.a.level = 3;
  const read = await s.getVocabProgress();
  read.a.level = 2;
  assert.equal((await s.getVocabProgress()).a.level, 1);
});

test('exportAll/importAll/clearAll include vocab progress', async () => {
  const a = createMemoryStorage();
  await a.putVocabProgress({ w: prog(2) });
  const data = await a.exportAll();
  assert.deepEqual(data.vocab, { w: prog(2) });
  const b = createMemoryStorage();
  await b.importAll(data);
  assert.deepEqual(await b.getVocabProgress(), { w: prog(2) });
  await b.clearAll();
  assert.deepEqual(await b.getVocabProgress(), {});
});

test('importAll tolerates data without a vocab field (version 1 files)', async () => {
  const s = createMemoryStorage();
  await s.putVocabProgress({ w: prog(2) });
  await s.importAll({ attempts: [], answers: [], stats: {} });
  assert.deepEqual(await s.getVocabProgress(), {});
});

test('export is version 2 and carries vocab; import round-trips it', async () => {
  assert.equal(EXPORT_VERSION, 2);
  const a = createMemoryStorage();
  await a.putVocabProgress({ w: prog(3) });
  const text = JSON.stringify(await buildExport(a, 1));
  const parsed = parseImport(text);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.data.vocab, { w: prog(3) });
});

const v1 = (extra = {}) => JSON.stringify({ app: EXPORT_APP, version: 1, attempts: [], answers: [], stats: {}, ...extra });

test('version 1 export files are still accepted and get empty vocab', () => {
  const r = parseImport(v1());
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.vocab, {});
});

test('version 2 files without a vocab object are rejected', () => {
  const r = parseImport(JSON.stringify({ app: EXPORT_APP, version: 2, attempts: [], answers: [], stats: {} }));
  assert.equal(r.ok, false);
});

test('malformed vocab progress entries are rejected', () => {
  const bad = (vocab) => parseImport(JSON.stringify({ app: EXPORT_APP, version: 2, attempts: [], answers: [], stats: {}, vocab }));
  assert.equal(bad({ w: { level: 4, correct: 0, wrong: 0, lastSeen: 0 } }).ok, false);
  assert.equal(bad({ w: { level: 1.5, correct: 0, wrong: 0, lastSeen: 0 } }).ok, false);
  assert.equal(bad({ w: { level: 1, correct: 'x', wrong: 0, lastSeen: 0 } }).ok, false);
  assert.equal(bad({ w: 5 }).ok, false);
  assert.equal(bad([]).ok, false);
  assert.equal(bad({ w: prog(1) }).ok, true);
});

test('unsupported versions are still rejected', () => {
  assert.equal(parseImport(v1({ version: 3 })).ok, false);
  assert.equal(parseImport(v1({ version: 0 })).ok, false);
});
