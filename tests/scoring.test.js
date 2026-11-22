import test from 'node:test';
import assert from 'node:assert/strict';
import { pct, scoreAttempt } from '../js/logic/scoring.js';

test('pct rounds and handles zero denominator', () => {
  assert.equal(pct(1, 3), 33);
  assert.equal(pct(2, 3), 67);
  assert.equal(pct(0, 0), 0);
});

test('scoreAttempt totals and groups by domain', () => {
  const items = [
    { domain: 'risk', correct: true },
    { domain: 'risk', correct: false },
    { domain: 'scope', correct: true },
    { domain: 'scope', correct: true },
  ];
  const r = scoreAttempt(items);
  assert.equal(r.total, 4);
  assert.equal(r.correct, 3);
  assert.equal(r.percent, 75);
  assert.deepEqual(r.byDomain.risk, { total: 2, correct: 1, percent: 50 });
  assert.deepEqual(r.byDomain.scope, { total: 2, correct: 2, percent: 100 });
});
