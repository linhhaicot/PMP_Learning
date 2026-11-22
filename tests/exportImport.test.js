import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStorage } from '../js/storage/memory.js';
import { buildExport, parseImport, EXPORT_APP, EXPORT_VERSION } from '../js/logic/exportImport.js';

test('export then import round-trips progress', async () => {
  const a = createMemoryStorage();
  await a.saveAttempt({ id: 'x', total: 1 });
  await a.saveAnswers([{ attemptId: 'x', questionId: 'q1', correct: true }]);
  await a.putStats({ q1: { correct: 1, wrong: 0, streak: 1, lastSeen: 5 } });

  const text = JSON.stringify(await buildExport(a, 123));
  const parsed = parseImport(text);
  assert.equal(parsed.ok, true);

  const b = createMemoryStorage();
  await b.importAll(parsed.data);
  assert.deepEqual(await b.listAttempts(), [{ id: 'x', total: 1 }]);
  assert.equal((await b.listAnswers()).length, 1);
  assert.deepEqual((await b.getStats()).q1.streak, 1);
});

test('export carries app name and version', async () => {
  const e = await buildExport(createMemoryStorage(), 1);
  assert.equal(e.app, EXPORT_APP);
  assert.equal(e.version, EXPORT_VERSION);
  assert.equal(e.exportedAt, 1);
});

test('parseImport rejects invalid JSON, foreign files and missing data', () => {
  assert.equal(parseImport('{nope').ok, false);
  assert.equal(parseImport(JSON.stringify({ app: 'other', version: 1 })).ok, false);
  assert.equal(parseImport(JSON.stringify({ app: EXPORT_APP, version: 99, attempts: [], answers: [], stats: {} })).ok, false);
  assert.equal(parseImport(JSON.stringify({ app: EXPORT_APP, version: EXPORT_VERSION, attempts: [], answers: [] })).ok, false);
  assert.equal(parseImport(JSON.stringify({ app: EXPORT_APP, version: EXPORT_VERSION, attempts: {}, answers: [], stats: {} })).ok, false);
});

test('a rejected import leaves existing progress untouched', async () => {
  const s = createMemoryStorage();
  await s.putStats({ q1: { correct: 1, wrong: 0, streak: 1, lastSeen: 1 } });
  const r = parseImport('garbage');
  if (r.ok) await s.importAll(r.data);
  assert.equal(Object.keys(await s.getStats()).length, 1);
});
