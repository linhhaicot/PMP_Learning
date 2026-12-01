import { pct } from './scoring.js';

export function domainAccuracy(answers) {
  const out = {};
  for (const a of answers) {
    const d = (out[a.domain] ??= { total: 0, correct: 0, percent: 0 });
    d.total++;
    if (a.correct) d.correct++;
  }
  for (const d of Object.values(out)) d.percent = pct(d.correct, d.total);
  return out;
}

// Per-domain accuracy summed from the attempts' own byDomain, so it also covers sessions synced from other devices.
export function domainAccuracyFromAttempts(attempts) {
  const out = {};
  for (const a of attempts) {
    for (const [domain, v] of Object.entries(a.byDomain ?? {})) {
      const d = (out[domain] ??= { total: 0, correct: 0, percent: 0 });
      d.total += v.total ?? 0;
      d.correct += v.correct ?? 0;
    }
  }
  for (const d of Object.values(out)) d.percent = pct(d.correct, d.total);
  return out;
}

export function dayKey(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function shiftDay(key, delta) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + delta, 12).getTime());
}

export function computeStreak(timestamps, now) {
  const days = new Set(timestamps.map(dayKey));
  let cursor = dayKey(now);
  if (!days.has(cursor)) cursor = shiftDay(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}

export function weeklyAccuracy(attempts, now, weeks = 6) {
  const WEEK = 7 * 24 * 3600 * 1000;
  const buckets = Array.from({ length: weeks }, (_, i) => ({ weeksAgo: weeks - 1 - i, total: 0, correct: 0, percent: 0 }));
  for (const a of attempts) {
    if (!Number.isFinite(a.finishedAt)) continue;
    const idx = Math.floor((now - a.finishedAt) / WEEK);
    if (idx < 0 || idx >= weeks) continue;
    const b = buckets[weeks - 1 - idx];
    b.total += a.total;
    b.correct += a.correct;
  }
  for (const b of buckets) b.percent = pct(b.correct, b.total);
  return buckets;
}
