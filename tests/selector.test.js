import test from 'node:test';
import assert from 'node:assert/strict';
import { filterQuestions, selectQuestions, selectWrongReview } from '../js/logic/selector.js';

const q = (id, domain, tags = []) => ({ id, domain, tags });
const bank = [
  q('a', 'risk', ['agile']),
  q('b', 'scope', ['predictive']),
  q('c', 'risk', []),
  q('d', 'finance', ['agile']),
];
const rng = () => 0.5;

test('empty filter returns everything', () => {
  assert.equal(filterQuestions(bank, {}).length, 4);
  assert.equal(filterQuestions(bank, { domains: [], tags: [] }).length, 4);
});

test('filter matches selected domain OR selected tag', () => {
  const ids = filterQuestions(bank, { domains: ['scope'], tags: ['agile'] }).map((x) => x.id).sort();
  assert.deepEqual(ids, ['a', 'b', 'd']);
});

test('selectQuestions prefers unseen, then previously wrong, over the rest', () => {
  const stats = {
    b: { correct: 2, wrong: 0, streak: 2, lastSeen: 1 },
    c: { correct: 0, wrong: 1, streak: 0, lastSeen: 1 },
    d: { correct: 3, wrong: 0, streak: 3, lastSeen: 1 },
  };
  const r = selectQuestions(bank, stats, {}, 2, rng);
  assert.deepEqual(r.questions.map((x) => x.id).sort(), ['a', 'c']);
  assert.equal(r.shortfall, false);
  assert.equal(r.available, 4);
});

test('selectQuestions never repeats a question and reports shortfall', () => {
  const r = selectQuestions(bank, {}, {}, 10, rng);
  assert.equal(r.questions.length, 4);
  assert.equal(new Set(r.questions.map((x) => x.id)).size, 4);
  assert.equal(r.shortfall, true);
});

test('selectWrongReview keeps only unmastered mistakes, most-wrong first', () => {
  const stats = {
    a: { correct: 0, wrong: 1, streak: 0, lastSeen: 5 },
    b: { correct: 0, wrong: 3, streak: 0, lastSeen: 9 },
    c: { correct: 2, wrong: 1, streak: 2, lastSeen: 1 }, // mastered
    d: { correct: 4, wrong: 0, streak: 4, lastSeen: 1 }, // never wrong
  };
  const r = selectWrongReview(bank, stats, 10);
  assert.deepEqual(r.questions.map((x) => x.id), ['b', 'a']);
  assert.equal(r.available, 2);
  assert.equal(r.shortfall, true);
});

test('selectWrongReview breaks ties by oldest lastSeen', () => {
  const stats = {
    a: { correct: 0, wrong: 2, streak: 0, lastSeen: 50 },
    b: { correct: 0, wrong: 2, streak: 0, lastSeen: 10 },
  };
  assert.deepEqual(selectWrongReview(bank, stats, 5).questions.map((x) => x.id), ['b', 'a']);
});
