import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuizletExport, mergeVocab, serializeVocab } from '../scripts/import-vocab.mjs';

const line = (term, def) => `${term}\t${def}`;

test('keeps only the term and the meaning, dropping phonetics and part of speech', () => {
  const text = [
    line('mentor', 'kèm cặp, hướng dẫn  ·  /ˈmentɔːr/  ·  (v)'),
    line('go-live date', 'ngày vận hành chính thức  ·  /ˌɡoʊ ˈlaɪv deɪt/  ·  (n)'),
  ].join('\n');
  const { words, skipped } = parseQuizletExport(text);
  assert.deepEqual(words, [
    { term: 'mentor', meaning: 'kèm cặp, hướng dẫn' },
    { term: 'go-live date', meaning: 'ngày vận hành chính thức' },
  ]);
  assert.deepEqual(skipped, []);
});

test('handles several phonetic segments and keeps parentheses that belong to the meaning', () => {
  const { words } = parseQuizletExport([
    line('estimate', 'ước lượng  ·  /ˈestɪmət/ · /ˈestɪmeɪt/  ·  (n/v)'),
    line('work performance report', 'báo cáo hiệu suất công việc (đầu ra của Monitor and Control Project Work)  ·  /wɝk/  ·  (n phr)'),
  ].join('\n'));
  assert.equal(words[0].meaning, 'ước lượng');
  assert.equal(words[1].meaning, 'báo cáo hiệu suất công việc (đầu ra của Monitor and Control Project Work)');
});

test('a definition without the separator is used whole', () => {
  assert.deepEqual(parseQuizletExport(line('x', 'chỉ có nghĩa')).words, [{ term: 'x', meaning: 'chỉ có nghĩa' }]);
});

test('ignores blank lines and CRLF line endings, and trims whitespace', () => {
  const { words } = parseQuizletExport(` a \t b  ·  /x/  ·  (n)\r\n\r\n c\td\r\n`);
  assert.deepEqual(words, [{ term: 'a', meaning: 'b' }, { term: 'c', meaning: 'd' }]);
});

test('skips lines with a missing tab or an empty term or meaning, and reports them', () => {
  const { words, skipped } = parseQuizletExport(['no tab here', '\tonly meaning', 'only term\t', 'ok\tfine'].join('\n'));
  assert.deepEqual(words, [{ term: 'ok', meaning: 'fine' }]);
  assert.deepEqual(skipped.map((s) => s.line), [1, 2, 3]);
});

test('skips duplicate terms case-insensitively, keeping the first', () => {
  const { words, skipped } = parseQuizletExport([line('Sponsor', 'một'), line('sponsor', 'hai')].join('\n'));
  assert.deepEqual(words, [{ term: 'Sponsor', meaning: 'một' }]);
  assert.match(skipped[0].reason, /duplicate/);
});

test('mergeVocab numbers new words from vocab-0001 in file order', () => {
  const r = mergeVocab([], [{ term: 'a', meaning: 'x' }, { term: 'b', meaning: 'y' }]);
  assert.deepEqual(r.words, [
    { id: 'vocab-0001', term: 'a', meaning: 'x' },
    { id: 'vocab-0002', term: 'b', meaning: 'y' },
  ]);
  assert.deepEqual({ added: r.added, updated: r.updated, removed: r.removed }, { added: 2, updated: 0, removed: 0 });
});

test('re-importing keeps the ids of known terms, updates meanings and appends new words', () => {
  const existing = [
    { id: 'vocab-0001', term: 'a', meaning: 'old' },
    { id: 'vocab-0002', term: 'b', meaning: 'same' },
    { id: 'vocab-0007', term: 'gone', meaning: 'x' },
  ];
  const r = mergeVocab(existing, [
    { term: 'B', meaning: 'same' },
    { term: 'a', meaning: 'new' },
    { term: 'c', meaning: 'fresh' },
  ]);
  assert.deepEqual(r.words, [
    { id: 'vocab-0002', term: 'B', meaning: 'same' },
    { id: 'vocab-0001', term: 'a', meaning: 'new' },
    { id: 'vocab-0008', term: 'c', meaning: 'fresh' }, // numbering continues after the highest id ever used
  ]);
  assert.deepEqual({ added: r.added, updated: r.updated, removed: r.removed, unchanged: r.unchanged }, { added: 1, updated: 1, removed: 1, unchanged: 1 });
});

test('serializeVocab writes one word per line and round-trips through JSON', () => {
  const words = [{ id: 'vocab-0001', term: 'a', meaning: 'x' }, { id: 'vocab-0002', term: 'b', meaning: 'y' }];
  const text = serializeVocab(4, words);
  assert.deepEqual(JSON.parse(text), { dataVersion: 4, words });
  assert.equal(text.trim().split('\n').length, words.length + 5); // braces, dataVersion, words [ ... ]
  assert.ok(text.endsWith('\n'));
});
