import { shuffle } from '../logic/selector.js';
import { normalizeText } from './validate.js';

export const LEARN_MIN_WORDS = 4;
export const LEARN_ROUND_SIZE = 10;

const levelOf = (progress, id) => progress[id]?.level ?? 0;

export function filterWords(words, progress, levels) {
  const wanted = new Set(levels);
  return words.filter((w) => wanted.has(levelOf(progress, w.id)));
}

// Other words with pairwise-distinct meanings, none equal to the target's meaning.
export function pickDistractors(word, allWords, n = 3, rng = Math.random) {
  const seen = new Set([normalizeText(word.meaning)]);
  const pool = [];
  for (const w of shuffle(allWords, rng)) {
    if (w.id === word.id) continue;
    const key = normalizeText(w.meaning);
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(w);
  }
  return pool.slice(0, n);
}

// Lowest level first, shuffled inside each level, at most `size` words.
export function buildLearnRound(words, progress, size = LEARN_ROUND_SIZE, rng = Math.random) {
  const byLevel = [[], [], [], []];
  for (const w of words) byLevel[levelOf(progress, w.id)].push(w);
  return byLevel.flatMap((list) => shuffle(list, rng)).slice(0, size);
}

export function buildLearnQuestion(word, allWords, rng = Math.random) {
  const options = shuffle(
    [word, ...pickDistractors(word, allWords, 3, rng)].map((w) => ({ id: w.id, meaning: w.meaning })),
    rng,
  );
  return { wordId: word.id, term: word.term, options, answerId: word.id };
}

export function canLearn(words) {
  return new Set(words.map((w) => normalizeText(w.meaning))).size >= LEARN_MIN_WORDS;
}

// Which levels a study session covers; default is everything except Mastered.
export const DEFAULT_LEVELS = new Set([0, 1, 2]);

export const levelsParam = (levels) => [...levels].sort((a, b) => a - b).join('-');

export function parseLevels(param) {
  const levels = new Set(
    String(param ?? '').split('-').filter((x) => /^[0-3]$/.test(x)).map(Number),
  );
  return levels.size ? levels : new Set(DEFAULT_LEVELS);
}
