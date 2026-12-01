import test from 'node:test';
import assert from 'node:assert/strict';
import { domainAccuracy, dayKey, computeStreak, weeklyAccuracy } from '../js/logic/stats.js';

const day = (d) => new Date(2026, 10, d, 12).getTime(); // 2026-11-<d> local noon

test('domainAccuracy aggregates answer rows', () => {
  const r = domainAccuracy([
    { domain: 'risk', correct: true },
    { domain: 'risk', correct: false },
    { domain: 'finance', correct: true },
  ]);
  assert.deepEqual(r.risk, { total: 2, correct: 1, percent: 50 });
  assert.deepEqual(r.finance, { total: 1, correct: 1, percent: 100 });
});

test('dayKey formats local date', () => {
  assert.equal(dayKey(day(5)), '2026-11-05');
});

test('streak counts consecutive days ending today', () => {
  assert.equal(computeStreak([day(22), day(21), day(20)], day(22)), 3);
});

test('streak survives a day with no practice yet today', () => {
  assert.equal(computeStreak([day(21), day(20)], day(22)), 2);
});

test('streak breaks on a gap and is 0 with no history', () => {
  assert.equal(computeStreak([day(22), day(20)], day(22)), 1);
  assert.equal(computeStreak([day(18)], day(22)), 0);
  assert.equal(computeStreak([], day(22)), 0);
});

test('streak works across a month boundary', () => {
  const oct31 = new Date(2026, 9, 31, 12).getTime();
  const nov1 = new Date(2026, 10, 1, 12).getTime();
  assert.equal(computeStreak([oct31, nov1], nov1), 2);
});

test('weeklyAccuracy buckets attempts into rolling 7-day windows', () => {
  const now = day(22);
  const attempts = [
    { finishedAt: day(21), total: 10, correct: 8 },
    { finishedAt: day(14), total: 10, correct: 5 },
  ];
  const r = weeklyAccuracy(attempts, now, 2);
  assert.equal(r.length, 2);
  assert.deepEqual(r[1], { weeksAgo: 0, total: 10, correct: 8, percent: 80 });
  assert.deepEqual(r[0], { weeksAgo: 1, total: 10, correct: 5, percent: 50 });
});

test('weeklyAccuracy skips attempts without a finite finishedAt', () => {
  const now = day(20);
  const r = weeklyAccuracy([
    { finishedAt: NaN, total: 5, correct: 5 },
    { finishedAt: 'x', total: 5, correct: 5 },
    { total: 5, correct: 5 },
    { finishedAt: now, total: 2, correct: 1 },
  ], now);
  assert.equal(r.reduce((n, b) => n + b.total, 0), 2);
});

import { domainAccuracyFromAttempts } from '../js/logic/stats.js';

test('domainAccuracyFromAttempts sums the per-domain results of every attempt', () => {
  const acc = domainAccuracyFromAttempts([
    { byDomain: { risk: { total: 10, correct: 7 }, scope: { total: 4, correct: 1 } } },
    { byDomain: { risk: { total: 10, correct: 3 } } },
    {},
  ]);
  assert.deepEqual(acc.risk, { total: 20, correct: 10, percent: 50 });
  assert.deepEqual(acc.scope, { total: 4, correct: 1, percent: 25 });
  assert.deepEqual(domainAccuracyFromAttempts([]), {});
});
