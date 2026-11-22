export const pct = (n, d) => (d === 0 ? 0 : Math.round((n / d) * 100));

export function scoreAttempt(items) {
  const total = items.length;
  const correct = items.filter((i) => i.correct).length;
  const byDomain = {};
  for (const i of items) {
    const d = (byDomain[i.domain] ??= { total: 0, correct: 0, percent: 0 });
    d.total++;
    if (i.correct) d.correct++;
  }
  for (const d of Object.values(byDomain)) d.percent = pct(d.correct, d.total);
  return { total, correct, percent: pct(correct, total), byDomain };
}
