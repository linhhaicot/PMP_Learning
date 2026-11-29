import { DOMAINS, MASTERY_STREAK } from '../config.js';

const pct = (n, d) => (d === 0 ? 0 : Math.round((n / d) * 100));

// Vocabulary: masteredPct = words at level 3; masteryPct also credits levels 1-2 partially.
export function vocabSummary(words, progress) {
  const counts = [0, 0, 0, 0];
  let sum = 0;
  for (const w of words) {
    const level = progress[w.id]?.level ?? 0;
    counts[level]++;
    sum += level;
  }
  const total = words.length;
  return { total, counts, masteredPct: pct(counts[3], total), masteryPct: pct(sum, 3 * total) };
}

// Questions: seen = answered at least once; mastered = current correct streak >= MASTERY_STREAK.
export function questionSummary(questions, stats) {
  const blank = () => ({ total: 0, seen: 0, mastered: 0, seenPct: 0, masteredPct: 0 });
  const all = blank();
  const byDomain = Object.fromEntries(DOMAINS.map((d) => [d, blank()]));
  for (const q of questions) {
    const s = stats[q.id];
    const seen = !!s && s.correct + s.wrong > 0;
    const mastered = seen && s.streak >= MASTERY_STREAK;
    for (const bucket of [all, byDomain[q.domain]]) {
      if (!bucket) continue;
      bucket.total++;
      if (seen) bucket.seen++;
      if (mastered) bucket.mastered++;
    }
  }
  for (const b of [all, ...Object.values(byDomain)]) {
    b.seenPct = pct(b.seen, b.total);
    b.masteredPct = pct(b.mastered, b.total);
  }
  return { ...all, byDomain };
}
