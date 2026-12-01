import test from 'node:test';
import assert from 'node:assert/strict';
import { looseTermRegex, termsInQuestion, focusWords } from '../js/vocab/focus.js';

const words = [
  { id: 'w1', term: 'escalate' }, { id: 'w2', term: 'risk register' },
  { id: 'w3', term: 'sponsor' }, { id: 'w4', term: 'unused' },
];
const q = (id, question, opts = ['x']) => ({ id, question, options: opts.map((t, i) => ({ key: 'ABCD'[i], text: t })) });

test('loose regex accepts simple inflections but not other words', () => {
  const re = looseTermRegex('escalate');
  for (const s of ['escalate', 'Escalated it', 'escalating', 'escalates']) assert.ok(re.test(s), s);
  assert.ok(!looseTermRegex('risk').test('brisk'));
});

test('termsInQuestion finds stem and option words, hardest first', () => {
  const question = q('q1', 'The sponsor wants to escalate', ['Update the risk register']);
  const found = termsInQuestion(question, words, { w3: { level: 2 }, w1: { level: 1 } });
  assert.deepEqual(found.map((f) => f.word.id), ['w2', 'w1', 'w3']);
  assert.equal(found[0].inStem, false);
  assert.equal(termsInQuestion(question, words, {}, 1).length, 1);
});

test('focusWords ranks words from wrong questions and skips mastered ones', () => {
  const questions = [q('a', 'escalate to the sponsor'), q('b', 'escalate again'), q('c', 'risk register'), q('d', 'escalate')];
  const stats = { a: { wrong: 1, correct: 0, streak: 0 }, b: { wrong: 1, correct: 0, streak: 0 }, c: { wrong: 1, correct: 0, streak: 0 } };
  const out = focusWords(words, questions, stats, { w3: { level: 3 } });
  assert.deepEqual(out.map((w) => w.id), ['w1', 'w2']); // d is not wrong; sponsor is mastered
  assert.deepEqual(focusWords(words, questions, {}, {}), []);
});
