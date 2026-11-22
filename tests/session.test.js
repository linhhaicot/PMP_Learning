import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession, answer, isLocked, goTo, next, prev, toggleMark, submit,
  remainingMs, isExpired, progress, gradeSession,
} from '../js/logic/session.js';

const mk = (over = {}) => createSession({
  id: 's1', type: 'quick', mode: 'practice', questionIds: ['a', 'b', 'c'], startedAt: 1000, ...over,
});

test('createSession starts active at index 0 with no deadline by default', () => {
  const s = mk();
  assert.equal(s.index, 0);
  assert.equal(s.status, 'active');
  assert.equal(s.deadline, null);
  assert.deepEqual(s.filter, {});
});

test('practice mode locks an answer once chosen', () => {
  let s = answer(mk(), 'a', 'B');
  assert.equal(isLocked(s, 'a'), true);
  s = answer(s, 'a', 'C');
  assert.equal(s.answers.a, 'B');
});

test('exam mode lets the answer change until submit', () => {
  let s = mk({ mode: 'exam' });
  s = answer(s, 'a', 'B');
  s = answer(s, 'a', 'C');
  assert.equal(s.answers.a, 'C');
  s = submit(s, 2000);
  assert.equal(s.status, 'submitted');
  assert.equal(s.submittedAt, 2000);
  assert.equal(answer(s, 'b', 'A').answers.b, undefined);
});

test('navigation clamps to valid indexes', () => {
  let s = mk();
  assert.equal(prev(s).index, 0);
  s = goTo(s, 99);
  assert.equal(s.index, 2);
  assert.equal(next(s).index, 2);
  assert.equal(goTo(s, -5).index, 0);
});

test('toggleMark flags and unflags', () => {
  let s = toggleMark(mk(), 'a');
  assert.equal(s.marked.a, true);
  s = toggleMark(s, 'a');
  assert.equal(s.marked.a, undefined);
});

test('timer: remaining time and expiry', () => {
  const s = mk({ mode: 'exam', minutes: 230 });
  assert.equal(s.deadline, 1000 + 230 * 60000);
  assert.equal(remainingMs(s, 1000), 230 * 60000);
  assert.equal(isExpired(s, s.deadline - 1), false);
  assert.equal(isExpired(s, s.deadline), true);
  assert.equal(remainingMs(s, s.deadline + 5000), 0);
  assert.equal(remainingMs(mk(), 5000), null);
});

test('progress counts answered questions', () => {
  const s = answer(answer(mk(), 'a', 'A'), 'b', 'B');
  assert.deepEqual(progress(s), { answered: 2, total: 3 });
});

test('gradeSession marks unanswered as incorrect and skips removed questions', () => {
  const byId = {
    a: { id: 'a', domain: 'risk', answer: 'B' },
    b: { id: 'b', domain: 'scope', answer: 'A' },
  }; // 'c' was removed from the bank
  let s = answer(mk(), 'a', 'B');
  const items = gradeSession(s, byId);
  assert.deepEqual(items, [
    { questionId: 'a', domain: 'risk', chosen: 'B', correct: true },
    { questionId: 'b', domain: 'scope', chosen: null, correct: false },
  ]);
});
