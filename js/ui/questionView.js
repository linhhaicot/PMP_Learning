import { h } from './dom.js';
import { keyTermsBox } from './keyTerms.js';

function renderExplanation(q, chosen, terms) {
  const ok = chosen === q.answer;
  const box = h('div', { class: 'explain' });
  box.append(h('div', { class: ok ? 'banner ok' : 'banner bad' },
    chosen == null ? `Not answered — correct answer: ${q.answer}`
      : ok ? 'Correct' : `Incorrect — correct answer: ${q.answer}`));
  box.append(h('h3', {}, 'Translation'), h('p', {}, q.question_vi));
  const kt = keyTermsBox(terms);
  if (kt) box.append(kt);
  for (const o of q.options) {
    const tag = o.key === q.answer ? 'Correct' : o.key === chosen ? 'Your choice (wrong)' : 'Wrong';
    box.append(h('div', { class: 'opt-explain' },
      h('strong', {}, `${o.key}. ${o.text_vi}`),
      h('span', { class: 'tag' }, ` — ${tag}`),
      h('p', {}, o.why)));
  }
  box.append(h('div', { class: 'pmi' }, h('h3', {}, 'PMI mindset'), h('p', {}, q.pmi_reasoning)));
  return box;
}

export function renderQuestion({ q, chosen, reveal, onChoose, terms }) {
  const wrap = h('div', { class: 'question' });
  wrap.append(h('p', { class: 'q-text' }, q.question));
  const list = h('div', { class: 'options' });
  for (const o of q.options) {
    const cls = ['option'];
    if (chosen === o.key) cls.push('chosen');
    if (reveal && o.key === q.answer) cls.push('correct');
    if (reveal && chosen === o.key && o.key !== q.answer) cls.push('wrong');
    list.append(h('button', {
      class: cls.join(' '),
      disabled: reveal,
      onClick: () => onChoose && onChoose(o.key),
    }, h('span', { class: 'key' }, o.key), h('span', {}, o.text)));
  }
  wrap.append(list);
  if (reveal) wrap.append(renderExplanation(q, chosen, terms));
  return wrap;
}
