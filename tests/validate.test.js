import test from 'node:test';
import assert from 'node:assert/strict';
import { validateQuestion, validateBank } from '../js/logic/validate.js';

const good = () => ({
  id: 'risk-0001', domain: 'risk', tags: ['agile'],
  question: 'Q?', question_vi: 'Hỏi?', pmi_reasoning: 'Because PMI.',
  options: [
    { key: 'A', text: 'a', text_vi: 'a', why: 'w' },
    { key: 'B', text: 'b', text_vi: 'b', why: 'w' },
  ],
  answer: 'B',
});

test('a good question has no errors', () => {
  assert.deepEqual(validateQuestion(good()), []);
});

test('flags unknown domain, missing translation and bad answer', () => {
  const q = good();
  q.domain = 'cooking';
  delete q.question_vi;
  q.answer = 'Z';
  const errs = validateQuestion(q).join('\n');
  assert.match(errs, /invalid domain/);
  assert.match(errs, /missing question_vi/);
  assert.match(errs, /answer "Z"/);
});

test('flags option missing why and duplicate option key', () => {
  const q = good();
  q.options[1].key = 'A';
  delete q.options[0].why;
  const errs = validateQuestion(q).join('\n');
  assert.match(errs, /missing why/);
  assert.match(errs, /duplicate option key A/);
});

test('validateBank flags duplicate ids and manifest count mismatch', () => {
  const files = { 'questions/risk.json': [good(), good()] };
  const errs = validateBank(files, { counts: { risk: 1 } }).join('\n');
  assert.match(errs, /duplicate id risk-0001/);
  assert.match(errs, /manifest count for risk is 1 but found 2/);
});

test('validateBank passes a consistent bank', () => {
  const counts = { risk: 1 };
  assert.deepEqual(validateBank({ 'questions/risk.json': [good()] }, { counts }), []);
});
