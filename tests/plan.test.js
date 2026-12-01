import test from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, phaseFor, planForToday, doneToday } from '../js/plan/plan.js';

const at = (m, d, h = 9) => new Date(2026, m - 1, d, h).getTime();
const words = Array.from({ length: 100 }, (_, i) => ({ id: `w${i}` }));
const questions = Array.from({ length: 240 }, (_, i) => ({ id: `q${i}`, domain: 'risk' }));
const base = { examDate: '2026-12-23', vocab: words, questions, vocabProgress: {}, stats: {} };

test('daysUntil counts calendar days regardless of time of day', () => {
  assert.equal(daysUntil('2026-12-23', at(11, 29, 23)), 24);
  assert.equal(daysUntil('2026-12-23', at(12, 23, 1)), 0);
  assert.equal(daysUntil('2026-12-23', at(12, 24)), -1);
});

test('phases follow the days left', () => {
  assert.equal(phaseFor(24), 'foundation');
  assert.equal(phaseFor(11), 'foundation');
  assert.equal(phaseFor(10), 'consolidate');
  assert.equal(phaseFor(4), 'consolidate');
  assert.equal(phaseFor(3), 'final');
  assert.equal(phaseFor(1), 'final');
  assert.equal(phaseFor(0), 'exam');
  assert.equal(phaseFor(-2), 'past');
});

test('on 29 Nov targets spread the remaining work over the days left', () => {
  const p = planForToday({ ...base, today: at(11, 29) });
  assert.equal(p.daysLeft, 24);
  assert.equal(p.phase, 'foundation');
  assert.equal(p.targets.vocab, Math.ceil(100 / 21));
  assert.equal(p.targets.questions, Math.ceil(240 / 23));
  assert.equal(p.targets.mock, false);
  assert.deepEqual(p.warnings, []);
});

test('mock exams are suggested on 13 Dec and 20 Dec only', () => {
  const mocks = [];
  for (let d = 29; d <= 52; d++) {
    const date = new Date(2026, 10, d, 9).getTime();
    if (planForToday({ ...base, today: date }).targets.mock) mocks.push(new Date(date).toISOString().slice(5, 10) );
  }
  assert.equal(mocks.length, 2);
  assert.equal(planForToday({ ...base, today: at(12, 13) }).targets.mock, true);
  assert.equal(planForToday({ ...base, today: at(12, 20) }).targets.mock, true);
});

test('a skipped day raises the next day goal', () => {
  const today = planForToday({ ...base, today: at(11, 29) }).targets.questions;
  const later = planForToday({ ...base, today: at(12, 5) }).targets.questions;
  assert.ok(later > today);
});

test('mastered work no longer counts towards the goal', () => {
  const stats = Object.fromEntries(questions.slice(0, 200).map((q) => [q.id, { correct: 2, wrong: 0, streak: 2 }]));
  const vocabProgress = Object.fromEntries(words.slice(0, 90).map((w) => [w.id, { level: 3, lastSeen: 1 }]));
  const p = planForToday({ ...base, today: at(11, 29), stats, vocabProgress });
  assert.equal(p.targets.questions, Math.ceil(40 / 23));
  assert.equal(p.targets.vocab, 1);
});

test('final phase has no new words: only weak words are reviewed, capped', () => {
  const p = planForToday({ ...base, today: at(12, 21) });
  assert.equal(p.phase, 'final');
  assert.equal(p.targets.vocab, 20);
  assert.ok(p.targets.questions <= 30);
});

test('exam day and past days have no targets', () => {
  assert.deepEqual(planForToday({ ...base, today: at(12, 23) }).targets, { vocab: 0, questions: 0, mock: false, keywords: 0 });
  assert.equal(planForToday({ ...base, today: at(12, 30) }).phase, 'past');
});

test('an impossible goal produces a warning', () => {
  const many = Array.from({ length: 1200 }, (_, i) => ({ id: `x${i}`, domain: 'risk' }));
  const p = planForToday({ ...base, questions: many, examDate: '2026-12-10', today: at(11, 29) });
  assert.equal(p.phase, 'foundation');
  assert.ok(p.warnings.length > 0);
});

test('doneToday sums todays attempts and words seen today', () => {
  const now = at(11, 29, 15);
  const done = doneToday({
    now,
    attempts: [{ finishedAt: at(11, 29, 8), total: 10 }, { finishedAt: at(11, 29, 12), total: 5 }, { finishedAt: at(11, 28, 12), total: 99 }],
    vocabProgress: { a: { lastSeen: at(11, 29, 7) }, b: { lastSeen: at(11, 28, 7) }, c: { lastSeen: 0 } },
  });
  assert.deepEqual(done, { questions: 15, vocab: 1, keywords: 0 });
});

test('key word goal is 5-15 a day, capped by how many exist, and counted from words seen today', () => {
  const t = (focusTotal, d = at(11, 29)) => planForToday({ ...base, today: d, focusTotal }).targets.keywords;
  assert.equal(t(0), 0);
  assert.equal(t(3), 3);
  assert.equal(t(40), 5);   // 40 / 23 days -> raised to the 5 minimum
  assert.equal(t(1000), 15);
  const now = at(11, 29);
  const done = doneToday({ attempts: [], vocabProgress: { a: { lastSeen: now }, b: { lastSeen: 1 } }, now, focusIds: ['a', 'b', 'c'] });
  assert.equal(done.keywords, 1);
});
