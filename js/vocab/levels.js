// Per-word progress: { level: 0..3, correct, wrong, lastSeen }. A missing record means level 0 (New).
export const LEVEL_LABELS = ['New', 'Learning', 'Familiar', 'Mastered'];
const MAX_LEVEL = 3;

const base = (prev) => prev ?? { level: 0, correct: 0, wrong: 0, lastSeen: 0 };
// A word that was never answered needs only two correct answers to be Mastered (New -> Familiar -> Mastered).
const up = (level) => (level === 0 ? 2 : Math.min(MAX_LEVEL, level + 1));
const down = (level) => Math.max(1, level - 1);

export function applyFlashcardAnswer(prev, known, now) {
  const p = base(prev);
  return {
    level: known ? up(p.level) : down(p.level),
    correct: p.correct + (known ? 1 : 0),
    wrong: p.wrong + (known ? 0 : 1),
    lastSeen: now,
  };
}

// Only the first attempt on a word in a Learn round changes its level; retries just refresh lastSeen.
export function applyLearnAnswer(prev, { correct, firstAttempt }, now) {
  const p = base(prev);
  if (!firstAttempt) return { ...p, lastSeen: now };
  return {
    level: correct ? up(p.level) : down(p.level),
    correct: p.correct + (correct ? 1 : 0),
    wrong: p.wrong + (correct ? 0 : 1),
    lastSeen: now,
  };
}

export function levelCounts(words, progress) {
  const counts = [0, 0, 0, 0];
  for (const w of words) counts[progress[w.id]?.level ?? 0]++;
  return counts;
}
