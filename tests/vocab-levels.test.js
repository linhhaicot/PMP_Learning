import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFlashcardAnswer, applyLearnAnswer, levelCounts, LEVEL_LABELS } from '../js/vocab/levels.js';

const p = (level, correct = 0, wrong = 0) => ({ level, correct, wrong, lastSeen: 1 });

test('four named levels', () => {
  assert.deepEqual(LEVEL_LABELS, ['New', 'Learning', 'Familiar', 'Mastered']);
});

test('flashcard Know: a New word jumps to Familiar, then Mastered (two correct answers), capped at Mastered', () => {
  assert.deepEqual(applyFlashcardAnswer(undefined, true, 10), { level: 2, correct: 1, wrong: 0, lastSeen: 10 });
  assert.equal(applyFlashcardAnswer(p(1), true, 10).level, 2);
  assert.equal(applyFlashcardAnswer(p(2), true, 10).level, 3);
  assert.equal(applyFlashcardAnswer(p(3), true, 10).level, 3);
});

test('flashcard Still learning drops one level but never below Learning', () => {
  assert.equal(applyFlashcardAnswer(undefined, false, 10).level, 1);
  assert.equal(applyFlashcardAnswer(p(1), false, 10).level, 1);
  assert.equal(applyFlashcardAnswer(p(2), false, 10).level, 1);
  assert.equal(applyFlashcardAnswer(p(3), false, 10).level, 2);
  assert.deepEqual(applyFlashcardAnswer(p(2, 4, 1), false, 10), { level: 1, correct: 4, wrong: 2, lastSeen: 10 });
});

test('learn: first-attempt correct moves up and counts as correct', () => {
  assert.deepEqual(applyLearnAnswer(p(1, 2, 0), { correct: true, firstAttempt: true }, 5), { level: 2, correct: 3, wrong: 0, lastSeen: 5 });
  assert.equal(applyLearnAnswer(p(3), { correct: true, firstAttempt: true }, 5).level, 3);
});

test('learn: first-attempt wrong drops a level (floor 1) and counts as wrong', () => {
  assert.deepEqual(applyLearnAnswer(p(3, 5, 0), { correct: false, firstAttempt: true }, 5), { level: 2, correct: 5, wrong: 1, lastSeen: 5 });
  assert.equal(applyLearnAnswer(undefined, { correct: false, firstAttempt: true }, 5).level, 1);
});

test('learn: retries only refresh lastSeen', () => {
  const before = p(2, 3, 1);
  assert.deepEqual(applyLearnAnswer(before, { correct: true, firstAttempt: false }, 9), { level: 2, correct: 3, wrong: 1, lastSeen: 9 });
  assert.deepEqual(applyLearnAnswer(before, { correct: false, firstAttempt: false }, 9), { level: 2, correct: 3, wrong: 1, lastSeen: 9 });
});

test('transitions do not mutate their input', () => {
  const before = Object.freeze(p(2));
  applyFlashcardAnswer(before, true, 1);
  applyLearnAnswer(before, { correct: true, firstAttempt: true }, 1);
});

test('levelCounts treats missing progress as New and ignores unknown ids', () => {
  const words = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const progress = { a: p(3), b: p(1), z: p(2) };
  assert.deepEqual(levelCounts(words, progress), [2, 1, 0, 1]);
});
