// Key terms inside questions: which vocabulary words appear in a question, and which words
// the learner keeps meeting in questions answered wrongly. Pure.
import { termVariants } from './links.js';
import { needsReview } from '../logic/mastery.js';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cache = new Map();

// Like termRegex but tolerant of simple inflections (escalate -> escalated, escalating, risks).
export function looseTermRegex(term) {
  if (cache.has(term)) return cache.get(term);
  const alts = [];
  for (const v of termVariants(term)) {
    const e = escapeRe(v);
    alts.push(`${e}(?:s|es|d|ed|ing)?`);
    if (/[^aeiou]e$/i.test(v)) alts.push(`${escapeRe(v.slice(0, -1))}ing`);
  }
  const re = alts.length ? new RegExp(`(?<![A-Za-z0-9])(?:${alts.join('|')})(?![A-Za-z0-9])`, 'i') : null;
  cache.set(term, re);
  return re;
}

const levelOf = (progress, id) => progress?.[id]?.level ?? 0;

// Words found in the question text or options, hardest (lowest level) first, stem matches before option matches.
export function termsInQuestion(q, words, progress, limit = 8) {
  const stem = q.question ?? '';
  const rest = (q.options ?? []).map((o) => o.text).join(' \n ');
  const found = [];
  for (const w of words) {
    const re = looseTermRegex(w.term);
    if (!re) continue;
    const inStem = re.test(stem);
    if (inStem || re.test(rest)) found.push({ word: w, inStem, level: levelOf(progress, w.id) });
  }
  return found
    .sort((a, b) => a.level - b.level || Number(b.inStem) - Number(a.inStem) || b.word.term.length - a.word.term.length)
    .slice(0, limit);
}

// Not-yet-mastered words that appear in questions the learner still gets wrong, most frequent first.
export function focusWords(words, questions, stats, progress, limit = 60, maxLevel = 3) {
  const wrong = questions.filter((q) => needsReview(stats?.[q.id]));
  const score = new Map();
  for (const q of wrong) {
    for (const t of termsInQuestion(q, words, progress, Infinity)) {
      if (t.level >= maxLevel) continue;
      score.set(t.word.id, (score.get(t.word.id) ?? 0) + 1);
    }
  }
  const byId = new Map(words.map((w) => [w.id, w]));
  return [...score.entries()]
    .sort((a, b) => b[1] - a[1] || levelOf(progress, a[0]) - levelOf(progress, b[0]) || a[0].localeCompare(b[0]))
    .slice(0, limit).map(([id]) => byId.get(id));
}
