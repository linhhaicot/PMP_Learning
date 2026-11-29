import test from 'node:test';
import assert from 'node:assert/strict';
import { termVariants, termRegex, buildLinks, validateLinks, wordLinks, filterWordsByDomain, weakQuestionIds } from '../js/vocab/links.js';
import { PATTERNS } from '../js/vocab/patterns.js';

const q = (id, domain, question, tags = [], extra = {}) => ({
  id, domain, tags, question, options: [{ key: 'A', text: extra.opt ?? 'x' }], pmi_reasoning: extra.reason ?? '',
});

test('termVariants splits slashes and parentheses', () => {
  assert.deepEqual(termVariants('change control board (CCB)'), ['change control board', 'CCB']);
  assert.deepEqual(termVariants('issue register / issue log'), ['issue register', 'issue log']);
  assert.deepEqual(termVariants('escalate'), ['escalate']);
});

test('termRegex matches whole words only, ignoring case', () => {
  const re = termRegex('risk register');
  assert.ok(re.test('Update the Risk Register now'));
  assert.ok(!re.test('risk registers'));
  assert.ok(termRegex('change control board (CCB)').test('ask the CCB'));
});

test('terms with regex characters do not break matching', () => {
  assert.ok(termRegex('a+b (c)').test('see a+b here'));
});

const words = [{ id: 'w1', term: 'escalate' }, { id: 'w2', term: 'risk register' }, { id: 'w3', term: 'unused' }];
const questions = [
  q('q1', 'risk', 'You should escalate the issue to the sponsor?', ['risk', 'agile']),
  q('q2', 'risk', 'Update the risk register before you escalate', ['risk']),
  q('q3', 'scope', 'Something else entirely', ['scope'], { opt: 'escalate' }),
  q('q4', 'governance', 'What should the project manager do FIRST?', ['agile']),
];

test('buildLinks derives domains, tags and example questions per word', () => {
  const { words: lw } = buildLinks(words, questions, []);
  assert.deepEqual(Object.keys(lw).sort(), ['w1', 'w2']); // w3 has no match
  assert.deepEqual(lw.w1.domains, ['risk', 'scope']);
  assert.deepEqual(lw.w1.questionIds.slice(0, 2).sort(), ['q1', 'q2']); // stem matches first
  assert.ok(lw.w1.questionIds.includes('q3'));
  assert.deepEqual(lw.w2.questionIds, ['q2']);
  assert.deepEqual(lw.w2.tags, ['risk']);
});

test('buildLinks attaches matching questions to each pattern', () => {
  const { patterns } = buildLinks([], questions, PATTERNS);
  assert.equal(patterns.length, PATTERNS.length);
  assert.deepEqual(patterns.find((p) => p.id === 'do-first').questionIds, ['q4']);
});

test('validateLinks accepts built links and rejects unknown ids', () => {
  const links = buildLinks(words, questions, PATTERNS);
  const wordIds = words.map((w) => w.id);
  const qIds = questions.map((x) => x.id);
  assert.deepEqual(validateLinks(links, wordIds, qIds), []);
  assert.ok(validateLinks(links, ['w1'], qIds).some((e) => e.includes('unknown word')));
  assert.ok(validateLinks(links, wordIds, ['q1']).some((e) => e.includes('unknown question')));
  assert.ok(validateLinks(null, [], []).length > 0);
});

test('wordLinks and filterWordsByDomain tolerate missing links', () => {
  assert.equal(wordLinks(null, 'w1'), null);
  const links = buildLinks(words, questions, []);
  assert.deepEqual(filterWordsByDomain(words, links, 'scope').map((w) => w.id), ['w1']);
  assert.equal(filterWordsByDomain(words, links, '').length, 3);
  assert.deepEqual(filterWordsByDomain(words, null, 'scope'), []);
});

test('weakQuestionIds only uses words below level 2, most shared first', () => {
  const links = buildLinks(words, questions, []);
  const ids = weakQuestionIds(words, links, { w1: { level: 3 } });
  assert.deepEqual(ids, ['q2']);
  const all = weakQuestionIds(words, links, {});
  assert.equal(all[0], 'q2'); // linked by both w1 and w2
});
