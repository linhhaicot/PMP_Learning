import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStorage } from '../js/storage/memory.js';
import { finalizeAttempt } from '../js/logic/progress.js';
import { createSession, answer } from '../js/logic/session.js';

const byId = {
  a: { id: 'a', domain: 'risk', answer: 'B' },
  b: { id: 'b', domain: 'scope', answer: 'A' },
  c: { id: 'c', domain: 'scope', answer: 'D' },
};

test('finalizeAttempt stores attempt, answers and stats, and clears the active session', async () => {
  const storage = createMemoryStorage();
  let s = createSession({ id: 's1', type: 'quick', mode: 'practice', questionIds: ['a', 'b', 'c'], startedAt: 1000, filter: { domains: ['risk'] } });
  s = answer(s, 'a', 'B'); // correct
  s = answer(s, 'b', 'C'); // wrong, 'c' unanswered
  await storage.saveActiveSession(s);

  const { attempt, score, items } = await finalizeAttempt(storage, s, byId, 61000);

  assert.equal(attempt.id, 's1');
  assert.equal(attempt.total, 3);
  assert.equal(attempt.correct, 1);
  assert.equal(attempt.percent, 33);
  assert.equal(attempt.durationSec, 60);
  assert.equal(attempt.finishedAt, 61000);
  assert.deepEqual(attempt.filter, { domains: ['risk'] });
  assert.equal(attempt.byDomain.scope.total, 2);
  assert.equal(score.correct, 1);
  assert.equal(items.length, 3);

  const rows = await storage.listAnswers();
  assert.equal(rows.length, 3);
  assert.equal(rows.find((r) => r.questionId === 'c').chosen, null);
  assert.equal(rows.every((r) => r.attemptId === 's1'), true);

  const stats = await storage.getStats();
  assert.deepEqual(stats.a, { correct: 1, wrong: 0, streak: 1, lastSeen: 61000 });
  assert.deepEqual(stats.b, { correct: 0, wrong: 1, streak: 0, lastSeen: 61000 });
  assert.equal(stats.c, undefined); // unanswered: no stat change

  assert.equal(await storage.getActiveSession(), null);
  assert.equal((await storage.listAttempts()).length, 1);
});

test('stats accumulate across attempts', async () => {
  const storage = createMemoryStorage();
  for (const [id, pick] of [['s1', 'C'], ['s2', 'B']]) {
    let s = createSession({ id, type: 'quick', mode: 'practice', questionIds: ['a'], startedAt: 1 });
    s = answer(s, 'a', pick);
    await finalizeAttempt(storage, s, byId, 10);
  }
  assert.deepEqual((await storage.getStats()).a, { correct: 1, wrong: 1, streak: 1, lastSeen: 10 });
});

test('finalizeAttempt caps finishedAt and duration at the exam deadline', async () => {
  const storage = createMemoryStorage();
  let s = createSession({ id: 'e1', type: 'mock', mode: 'exam', questionIds: ['a'], startedAt: 1000, minutes: 10, filter: {} });
  assert.ok(s.deadline);
  s = answer(s, 'a', 'B');
  const late = s.deadline + 10 * 3600 * 1000;
  const { attempt } = await finalizeAttempt(storage, s, byId, late);
  assert.equal(attempt.finishedAt, s.deadline);
  assert.equal(attempt.durationSec, 600);
  assert.equal((await storage.listAnswers())[0].answeredAt, s.deadline);
});
