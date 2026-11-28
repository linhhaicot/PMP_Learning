import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, currentId, answerRound, isRoundDone, roundSummary } from '../js/vocab/round.js';

test('a new round asks the words in order', () => {
  const r = createRound(['a', 'b', 'c']);
  assert.equal(currentId(r), 'a');
  assert.equal(isRoundDone(r), false);
});

test('a correct first attempt removes the word and is a first-attempt event', () => {
  const { state, event } = answerRound(createRound(['a', 'b']), true);
  assert.deepEqual(event, { id: 'a', correct: true, firstAttempt: true });
  assert.equal(currentId(state), 'b');
});

test('a wrong answer sends the word to the end of the queue', () => {
  const { state, event } = answerRound(createRound(['a', 'b', 'c']), false);
  assert.deepEqual(event, { id: 'a', correct: false, firstAttempt: true });
  assert.equal(currentId(state), 'b');
  const a2 = answerRound(answerRound(state, true).state, true).state;
  assert.equal(currentId(a2), 'a');
});

test('retries are reported as not first attempts', () => {
  let s = createRound(['a']);
  s = answerRound(s, false).state;
  const wrongAgain = answerRound(s, false);
  assert.deepEqual(wrongAgain.event, { id: 'a', correct: false, firstAttempt: false });
  const right = answerRound(wrongAgain.state, true);
  assert.deepEqual(right.event, { id: 'a', correct: true, firstAttempt: false });
  assert.equal(isRoundDone(right.state), true);
});

test('the round ends only when every word was answered correctly', () => {
  let s = createRound(['a', 'b']);
  s = answerRound(s, true).state;
  assert.equal(isRoundDone(s), false);
  s = answerRound(s, false).state;
  assert.equal(isRoundDone(s), false);
  s = answerRound(s, true).state;
  assert.equal(isRoundDone(s), true);
  assert.equal(currentId(s), null);
});

test('answering a finished round changes nothing', () => {
  const done = answerRound(createRound(['a']), true).state;
  const again = answerRound(done, true);
  assert.equal(again.event, null);
  assert.deepEqual(again.state, done);
});

test('roundSummary counts first-try correct words', () => {
  let s = createRound(['a', 'b', 'c']);
  s = answerRound(s, true).state; // a first try
  s = answerRound(s, false).state; // b missed
  s = answerRound(s, true).state; // c first try
  s = answerRound(s, true).state; // b retry
  assert.deepEqual(roundSummary(s), { total: 3, firstTryCorrect: 2, retried: 1 });
});

test('transitions do not mutate the previous state', () => {
  const s = createRound(['a', 'b']);
  const snapshot = JSON.stringify(s);
  answerRound(s, false);
  assert.equal(JSON.stringify(s), snapshot);
});
