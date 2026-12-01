import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeMaps, mergeAttempts, mergeSettings } from '../js/sync/merge.js';
import { runSync, createScheduler, withSyncHooks } from '../js/sync/engine.js';
import { createMemoryStorage } from '../js/storage/memory.js';

const p = (level, lastSeen) => ({ level, correct: 1, wrong: 0, lastSeen });

test('mergeMaps: newer wins, missing items are copied, ties keep local', () => {
  const local = { a: p(3, 200), b: p(1, 100), c: p(2, 50) };
  const remote = { a: p(1, 100), b: p(2, 300), d: p(1, 10), c: p(2, 50) };
  const m = mergeMaps(local, remote);
  assert.equal(m.merged.a.level, 3);
  assert.equal(m.merged.b.level, 2);
  assert.ok(m.merged.d && m.merged.c);
  assert.deepEqual(Object.keys(m.push), ['a']);
  assert.deepEqual(Object.keys(m.pull).sort(), ['b', 'd']);
});

test('mergeMaps never drops items present on one side only', () => {
  const m = mergeMaps({ x: p(1, 1) }, { y: p(1, 1) });
  assert.deepEqual(Object.keys(m.merged).sort(), ['x', 'y']);
});

test('mergeAttempts is a union by id', () => {
  const r = mergeAttempts([{ id: '1' }, { id: '2' }], [{ id: '2' }, { id: '3' }]);
  assert.deepEqual(r.push.map((a) => a.id), ['1']);
  assert.deepEqual(r.pull.map((a) => a.id), ['3']);
});

test('mergeSettings: newer updatedAt wins', () => {
  assert.deepEqual(mergeSettings({ examDate: 'a', updatedAt: 2 }, { examDate: 'b', updatedAt: 1 }), { winner: { examDate: 'a', updatedAt: 2 }, push: true, pull: false });
  assert.equal(mergeSettings({ examDate: 'a', updatedAt: 1 }, { examDate: 'b', updatedAt: 2 }).pull, true);
  assert.equal(mergeSettings(null, { examDate: 'b', updatedAt: 2 }).pull, true);
  assert.equal(mergeSettings({ examDate: 'a', updatedAt: 1 }, null).push, true);
  assert.deepEqual(mergeSettings(null, null), { winner: null, push: false, pull: false });
});

function fakeRemote(initial = {}) {
  const data = { vocab: {}, stats: {}, attempts: [], settings: null, ...initial };
  const pushes = [];
  return {
    pushes,
    data,
    async pull() { return structuredClone(data); },
    async push(x) {
      pushes.push(structuredClone(x));
      Object.assign(data.vocab, x.vocab);
      Object.assign(data.stats, x.stats);
      data.attempts.push(...x.attempts);
      if (x.settings) data.settings = x.settings;
    },
  };
}
const memSettings = (init = null) => { let v = init; return { get: () => v, set: (x) => { v = x; } }; };

test('runSync: a word mastered on device A shows as mastered on device B and nothing is lost', async () => {
  const remote = fakeRemote();
  const a = createMemoryStorage();
  const b = createMemoryStorage();
  await a.putVocabProgress({ w1: p(3, 500) });
  await b.putVocabProgress({ w2: p(2, 400) });
  await runSync({ storage: a, remote, settings: memSettings() });
  const r = await runSync({ storage: b, remote, settings: memSettings() });
  assert.equal((await b.getVocabProgress()).w1.level, 3);
  assert.equal(r.pulled, 1);
  await runSync({ storage: a, remote, settings: memSettings() });
  assert.equal((await a.getVocabProgress()).w2.level, 2);
});

test('runSync pushes only what changed and a second run is a no-op', async () => {
  const remote = fakeRemote();
  const s = createMemoryStorage();
  await s.putVocabProgress({ w: p(1, 10) });
  await s.putStats({ q: { correct: 1, wrong: 0, streak: 1, lastSeen: 10 } });
  await s.saveAttempt({ id: 'a1', finishedAt: 1, total: 1 });
  const first = await runSync({ storage: s, remote, settings: memSettings() });
  assert.equal(first.pushed, 3);
  const second = await runSync({ storage: s, remote, settings: memSettings() });
  assert.deepEqual(second, { pulled: 0, pushed: 0 });
  assert.equal(remote.pushes.length, 1);
});

test('runSync syncs the exam date both ways', async () => {
  const remote = fakeRemote({ settings: { examDate: '2026-12-23', updatedAt: 9 } });
  const settings = memSettings({ examDate: '2026-12-01', updatedAt: 1 });
  await runSync({ storage: createMemoryStorage(), remote, settings });
  assert.equal(settings.get().examDate, '2026-12-23');
});

test('a failing remote pull leaves local data untouched', async () => {
  const s = createMemoryStorage();
  await s.putVocabProgress({ w: p(2, 5) });
  const remote = { pull: async () => { throw new Error('offline'); }, push: async () => {} };
  await assert.rejects(runSync({ storage: s, remote, settings: memSettings() }), /offline/);
  assert.equal((await s.getVocabProgress()).w.level, 2);
});

test('createScheduler debounces and runs once; a schedule during a run runs again', async () => {
  const timers = [];
  let runs = 0;
  let release;
  const sch = createScheduler(() => { runs++; return new Promise((r) => { release = r; }); }, {
    setTimer: (fn) => { timers.push(fn); return timers.length; }, clearTimer: () => {},
  });
  sch.schedule(); sch.schedule();
  timers.at(-1)();
  assert.equal(runs, 1);
  sch.schedule();
  timers.at(-1)();            // fires while the first run is still going
  assert.equal(runs, 1);
  release();
  await new Promise((r) => setImmediate(r));
  timers.at(-1)();
  assert.equal(runs, 2);
});

test('createScheduler reports errors instead of throwing', async () => {
  const timers = [];
  const errors = [];
  const sch = createScheduler(async () => { throw new Error('x'); }, {
    setTimer: (fn) => { timers.push(fn); return 1; }, clearTimer: () => {}, onError: (e) => errors.push(e.message),
  });
  sch.schedule();
  timers[0]();
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(errors, ['x']);
});

test('withSyncHooks calls onWrite after syncable writes only and survives a throwing hook', async () => {
  const s = createMemoryStorage();
  let n = 0;
  const hooked = withSyncHooks(s, () => { n++; throw new Error('hook'); });
  await hooked.putVocabProgress({ w: p(1, 1) });
  await hooked.putStats({});
  await hooked.saveAttempt({ id: 'a' });
  await hooked.saveAnswers([]);
  await hooked.getVocabProgress();
  assert.equal(n, 3);
  assert.equal((await s.getVocabProgress()).w.level, 1);
});

import { finalizeAttempt } from '../js/logic/progress.js';
import { createSession, answer } from '../js/logic/session.js';
import { questionSummary } from '../js/logic/progress-summary.js';
import { domainAccuracyFromAttempts } from '../js/logic/stats.js';

test('a finished practice session shows up on the other device: stats, attempt and domain accuracy', async () => {
  const qs = { q1: { id: 'q1', domain: 'risk', answer: 'A' }, q2: { id: 'q2', domain: 'scope', answer: 'B' } };
  const A = createMemoryStorage();
  const B = createMemoryStorage();
  const remote = fakeRemote();
  let s = createSession({ id: 's1', type: 'quick', mode: 'practice', questionIds: ['q1', 'q2'], startedAt: 1000 });
  s = answer(answer(s, 'q1', 'A'), 'q2', 'C');
  await finalizeAttempt(A, s, qs, 2000);
  await runSync({ storage: A, remote, settings: memSettings() });
  await runSync({ storage: B, remote, settings: memSettings() });

  const attempts = await B.listAttempts();
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].correct, 1);
  const sum = questionSummary(Object.values(qs), await B.getStats());
  assert.equal(sum.seen, 2);
  assert.deepEqual(domainAccuracyFromAttempts(attempts).risk, { total: 1, correct: 1, percent: 100 });
  assert.deepEqual(domainAccuracyFromAttempts(attempts).scope, { total: 1, correct: 0, percent: 0 });
});
