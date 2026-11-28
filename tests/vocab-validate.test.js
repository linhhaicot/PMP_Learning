import test from 'node:test';
import assert from 'node:assert/strict';
import { validateWord, validateVocab, normalizeText } from '../js/vocab/validate.js';

const w = (over = {}) => ({ id: 'vocab-0001', term: 'baseline', meaning: 'đường cơ sở', ...over });

test('a word with an id, a term and a meaning is valid', () => {
  assert.deepEqual(validateWord(w()), []);
});

test('flags missing id, term and meaning', () => {
  const errs = validateWord({}).join('\n');
  assert.match(errs, /missing id/);
  assert.match(errs, /missing term/);
  assert.match(errs, /missing meaning/);
});

test('rejects non-objects and blank strings', () => {
  assert.match(validateWord(null).join(), /not an object/);
  assert.match(validateWord(w({ term: '   ' })).join(), /missing term/);
});

test('normalizeText lower-cases and collapses whitespace', () => {
  assert.equal(normalizeText('  Cost   Baseline '), 'cost baseline');
});

test('validateVocab flags duplicate ids and duplicate terms (case-insensitive)', () => {
  const errs = validateVocab([w(), w({ term: 'other' }), w({ id: 'vocab-0002', term: 'BASELINE' })]).join('\n');
  assert.match(errs, /duplicate id vocab-0001/);
  assert.match(errs, /duplicate term "BASELINE"/);
});

test('validateVocab passes a consistent list and requires an array', () => {
  assert.deepEqual(validateVocab([w(), w({ id: 'vocab-0002', term: 'sponsor', meaning: 'nhà tài trợ' })]), []);
  assert.match(validateVocab({}).join(), /must be an array/);
});
