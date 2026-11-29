import test from 'node:test';
import assert from 'node:assert/strict';
import { vocabSummary, questionSummary } from '../js/logic/progress-summary.js';

const words = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

test('vocabSummary counts levels and computes both percentages', () => {
  const s = vocabSummary(words, { a: { level: 3 }, b: { level: 2 }, c: { level: 1 } });
  assert.deepEqual(s.counts, [1, 1, 1, 1]);
  assert.equal(s.total, 4);
  assert.equal(s.masteredPct, 25);
  assert.equal(s.masteryPct, 50); // (3+2+1)/12
});

test('vocabSummary of an empty list is all zero', () => {
  assert.deepEqual(vocabSummary([], {}), { total: 0, counts: [0, 0, 0, 0], masteredPct: 0, masteryPct: 0 });
});

test('questionSummary counts seen and mastered, overall and by domain', () => {
  const qs = [
    { id: 'q1', domain: 'risk' }, { id: 'q2', domain: 'risk' },
    { id: 'q3', domain: 'scope' }, { id: 'q4', domain: 'scope' },
  ];
  const stats = {
    q1: { correct: 2, wrong: 0, streak: 2 },
    q2: { correct: 0, wrong: 1, streak: 0 },
    q3: { correct: 1, wrong: 0, streak: 1 },
  };
  const s = questionSummary(qs, stats);
  assert.equal(s.total, 4);
  assert.equal(s.seen, 3);
  assert.equal(s.mastered, 1);
  assert.equal(s.seenPct, 75);
  assert.equal(s.masteredPct, 25);
  assert.equal(s.byDomain.risk.seen, 2);
  assert.equal(s.byDomain.risk.masteredPct, 50);
  assert.equal(s.byDomain.finance.total, 0);
});

test('a question with a streak but no answers is not counted as seen', () => {
  const s = questionSummary([{ id: 'q', domain: 'risk' }], { q: { correct: 0, wrong: 0, streak: 5 } });
  assert.equal(s.seen, 0);
  assert.equal(s.mastered, 0);
});
