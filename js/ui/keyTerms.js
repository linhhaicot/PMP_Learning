import { h } from './dom.js';
import { termsInQuestion, focusWords } from '../vocab/focus.js';
import { filterWordsByDomain } from '../vocab/links.js';
import { LEVEL_LABELS } from '../vocab/levels.js';

export const FOCUS = 'focus'; // pseudo domain: words met in questions answered wrongly

// Returns q -> key terms found in the question. Never throws: failures just mean no terms.
export async function keyTermsFor(ctx) {
  let progress = {};
  try { progress = await ctx.storage.getVocabProgress(); } catch { /* terms still show, without levels */ }
  return (q) => {
    try { return termsInQuestion(q, ctx.vocab, progress); } catch { return []; }
  };
}

export async function scopedWords(ctx, domain) {
  if (domain !== FOCUS) return filterWordsByDomain(ctx.vocab, ctx.links, domain);
  const [stats, progress] = await Promise.all([ctx.storage.getStats(), ctx.storage.getVocabProgress()]);
  return focusWords(ctx.vocab, ctx.questions, stats, progress, 60);
}

// "Key terms" block: term, meaning (Vietnamese, so shown only after answering) and the learner's level.
export function keyTermsBox(terms) {
  if (!terms?.length) return null;
  return h('div', { class: 'pmi' },
    h('h3', {}, 'Key terms'),
    ...terms.map((t) => h('p', {},
      h('strong', {}, t.word.term), ` — ${t.word.meaning} `,
      h('span', { class: 'muted' }, `(${LEVEL_LABELS[t.level]})`))));
}
