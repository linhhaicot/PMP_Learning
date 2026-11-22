import { isSeen, needsReview } from './mastery.js';

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function filterQuestions(questions, { domains = [], tags = [] } = {}) {
  if (!domains.length && !tags.length) return questions.slice();
  return questions.filter((q) => domains.includes(q.domain) || q.tags.some((t) => tags.includes(t)));
}

export function selectQuestions(questions, stats, filter, count, rng = Math.random) {
  const pool = filterQuestions(questions, filter);
  const unseen = [];
  const wrong = [];
  const rest = [];
  for (const q of pool) {
    const s = stats[q.id];
    if (!isSeen(s)) unseen.push(q);
    else if (s.wrong > 0) wrong.push(q);
    else rest.push(q);
  }
  const ordered = [...shuffle(unseen, rng), ...shuffle(wrong, rng), ...shuffle(rest, rng)];
  const picked = shuffle(ordered.slice(0, count), rng);
  return { questions: picked, available: pool.length, shortfall: picked.length < count };
}

export function selectWrongReview(questions, stats, count) {
  const cand = questions.filter((q) => needsReview(stats[q.id]));
  cand.sort((a, b) => stats[b.id].wrong - stats[a.id].wrong || stats[a.id].lastSeen - stats[b.id].lastSeen);
  const picked = cand.slice(0, count);
  return { questions: picked, available: cand.length, shortfall: picked.length < count };
}
