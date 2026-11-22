import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAnswer, isSeen, needsReview, isMastered } from '../js/logic/mastery.js';

test('first correct answer creates a stat with streak 1', () => {
  assert.deepEqual(applyAnswer(undefined, true, 100), { correct: 1, wrong: 0, streak: 1, lastSeen: 100 });
});

test('a wrong answer resets the streak and counts the mistake', () => {
  const s1 = applyAnswer(undefined, true, 1);
  const s2 = applyAnswer(s1, false, 2);
  assert.deepEqual(s2, { correct: 1, wrong: 1, streak: 0, lastSeen: 2 });
});

test('isSeen is false for missing or empty stats', () => {
  assert.equal(isSeen(undefined), false);
  assert.equal(isSeen({ correct: 0, wrong: 0, streak: 0, lastSeen: 0 }), false);
  assert.equal(isSeen({ correct: 1, wrong: 0, streak: 1, lastSeen: 1 }), true);
});

test('needsReview after a mistake until 2 consecutive correct answers', () => {
  let s = applyAnswer(undefined, false, 1);
  assert.equal(needsReview(s), true);
  s = applyAnswer(s, true, 2);
  assert.equal(needsReview(s), true);
  assert.equal(isMastered(s), false);
  s = applyAnswer(s, true, 3);
  assert.equal(needsReview(s), false);
  assert.equal(isMastered(s), true);
});

test('a question never answered wrong never needs review', () => {
  const s = applyAnswer(undefined, true, 1);
  assert.equal(needsReview(s), false);
  assert.equal(isMastered(s), false);
});
