import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterWords, pickDistractors, buildLearnRound, buildLearnQuestion, canLearn, LEARN_MIN_WORDS,
  parseLevels, levelsParam, DEFAULT_LEVELS,
} from '../js/vocab/deck.js';

// deterministic pseudo-random numbers in [0, 1)
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const words = [
  { id: 'a', term: 'alpha', meaning: 'một' },
  { id: 'b', term: 'beta', meaning: 'hai' },
  { id: 'c', term: 'gamma', meaning: 'ba' },
  { id: 'd', term: 'delta', meaning: 'bốn' },
  { id: 'e', term: 'epsilon', meaning: 'năm' },
  { id: 'f', term: 'zeta', meaning: 'Hai ' }, // same meaning as b after normalising
];
const lv = (level) => ({ level, correct: 0, wrong: 0, lastSeen: 0 });

test('filterWords keeps words whose level is selected; missing progress is New', () => {
  const progress = { a: lv(3), b: lv(1), c: lv(2) };
  assert.deepEqual(filterWords(words, progress, [0]).map((w) => w.id), ['d', 'e', 'f']);
  assert.deepEqual(filterWords(words, progress, new Set([1, 2])).map((w) => w.id), ['b', 'c']);
  assert.deepEqual(filterWords(words, progress, []).map((w) => w.id), []);
});

test('pickDistractors returns n other words with distinct, different meanings', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const d = pickDistractors(words[1], words, 3, seeded(seed));
    assert.equal(d.length, 3);
    const meanings = d.map((x) => x.meaning.trim().toLowerCase());
    assert.equal(new Set(meanings).size, 3);
    assert.ok(!meanings.includes('hai'), 'must not repeat the correct meaning');
    assert.ok(!d.some((x) => x.id === 'b'));
  }
});

test('pickDistractors returns fewer when the pool is small', () => {
  const small = [words[0], words[1], words[2]];
  assert.equal(pickDistractors(words[0], small, 3, seeded()).length, 2);
});

test('buildLearnRound takes at most `size` words, lowest level first', () => {
  const progress = { a: lv(3), b: lv(2), c: lv(2), d: lv(1), e: lv(1), f: lv(1) };
  const round = buildLearnRound(words, progress, 4, seeded(7));
  assert.equal(round.length, 4);
  const levels = round.map((w) => progress[w.id].level);
  assert.deepEqual(levels, [...levels].sort((x, y) => x - y));
  assert.ok(round.every((w) => progress[w.id].level <= 2));
  assert.deepEqual(new Set(round.map((w) => w.id)).size, 4);
});

test('buildLearnRound returns everything when there are fewer words than size', () => {
  assert.equal(buildLearnRound(words.slice(0, 3), {}, 10, seeded()).length, 3);
});

test('buildLearnQuestion has the correct meaning exactly once among 4 shuffled options', () => {
  const q = buildLearnQuestion(words[0], words, seeded(3));
  assert.equal(q.wordId, 'a');
  assert.equal(q.term, 'alpha');
  assert.equal(q.options.length, 4);
  assert.equal(q.options.filter((o) => o.id === q.answerId).length, 1);
  assert.equal(q.answerId, 'a');
  assert.equal(q.options.find((o) => o.id === 'a').meaning, 'một');
});

test('canLearn needs enough words with distinct meanings', () => {
  assert.equal(LEARN_MIN_WORDS, 4);
  assert.equal(canLearn(words), true);
  assert.equal(canLearn(words.slice(0, 3)), false);
  assert.equal(canLearn([words[1], words[5], words[0], words[2]]), false); // b and f share a meaning -> only 3 distinct
});

test('levels travel in the URL as a dash-separated string', () => {
  assert.equal(levelsParam(new Set([2, 0, 1])), '0-1-2');
  assert.deepEqual([...parseLevels('0-1-2')], [0, 1, 2]);
  assert.deepEqual([...parseLevels('3')], [3]);
});

test('parseLevels falls back to the default for missing or invalid input', () => {
  assert.deepEqual([...DEFAULT_LEVELS], [0, 1, 2]);
  assert.deepEqual([...parseLevels(undefined)], [0, 1, 2]);
  assert.deepEqual([...parseLevels('')], [0, 1, 2]);
  assert.deepEqual([...parseLevels('x-9')], [0, 1, 2]);
  assert.deepEqual([...parseLevels('1-x-9-3')], [1, 3]);
});
