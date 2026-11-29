import { h } from './dom.js';
import { launchQuestions } from './launch.js';
import { wordLinks } from '../vocab/links.js';
import { DOMAIN_LABELS } from '../config.js';

// "Used in: Risk · 3 questions [Practise]" for a word; nothing when the word has no links.
export function linkLine(ctx, wordId) {
  const l = wordLinks(ctx.links, wordId);
  if (!l || !l.questionIds.length) return null;
  const domains = l.domains.map((d) => DOMAIN_LABELS[d] ?? d).join(', ');
  const tags = l.tags.length ? ` · ${l.tags.join(', ')}` : '';
  return h('div', { class: 'row' },
    h('span', { class: 'muted' }, `Used in: ${domains}${tags} · ${l.questionIds.length} question(s)`),
    h('button', { class: 'link', onClick: (e) => { e.stopPropagation(); launchQuestions(ctx, l.questionIds); } }, 'Practise'));
}
