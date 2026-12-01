import { h, mount } from './dom.js';
import { go } from './router.js';
import { renderQuestion } from './questionView.js';
import { keyTermsFor } from './keyTerms.js';
import { DOMAINS, DOMAIN_LABELS, SESSION_TYPES } from '../config.js';

const pad = (n) => String(n).padStart(2, '0');
const fmtDuration = (sec) => `${Math.floor(sec / 60)}:${pad(sec % 60)}`;

export async function resultScreen(ctx, [attemptId]) {
  const attempts = await ctx.storage.listAttempts();
  const attempt = attempts.find((a) => a.id === attemptId);
  if (!attempt) {
    return h('div', { class: 'screen' }, h('p', {}, 'Result not found.'), h('button', { onClick: () => go('') }, 'Home'));
  }
  const rows = (await ctx.storage.listAnswers()).filter((r) => r.attemptId === attemptId);
  const termsOf = await keyTermsFor(ctx);
  const list = h('div', { class: 'screen', style: 'padding:0' });

  function drawList(onlyWrong) {
    const items = rows.filter((r) => ctx.byId[r.questionId] && (!onlyWrong || !r.correct));
    mount(list, ...items.map((r) => {
      const q = ctx.byId[r.questionId];
      const title = q.question.length > 90 ? q.question.slice(0, 90) + '…' : q.question;
      return h('details', { class: 'item' },
        h('summary', {}, `${r.correct ? '✓' : '✗'} ${title}`),
        renderQuestion({ q, chosen: r.chosen, reveal: true, terms: termsOf(q) }));
    }));
    if (!items.length) mount(list, h('p', { class: 'muted' }, 'Nothing to show.'));
  }

  const domainRows = DOMAINS.filter((d) => attempt.byDomain?.[d]).map((d) => {
    const s = attempt.byDomain[d];
    const w = Math.max(0, Math.min(100, Number(s.percent) || 0));
    return h('div', { class: 'barrow' },
      h('span', {}, DOMAIN_LABELS[d]),
      h('div', { class: 'track' }, h('div', { class: 'fill', style: `width:${w}%` })),
      h('span', {}, `${s.percent}% (${s.correct}/${s.total})`));
  });

  drawList(false);
  return h('div', { class: 'screen' },
    h('div', { class: 'card' },
      h('span', { class: 'muted' }, SESSION_TYPES[attempt.type]?.label ?? attempt.type),
      h('div', { class: 'big' }, `${attempt.percent}%`),
      h('span', {}, `${attempt.correct} / ${attempt.total} correct · ${fmtDuration(attempt.durationSec)}`)),
    domainRows.length ? h('div', { class: 'card' }, h('h2', {}, 'By domain'), ...domainRows) : null,
    h('div', { class: 'row' },
      h('button', { onClick: () => drawList(false) }, 'All questions'),
      h('button', { onClick: () => drawList(true) }, 'Wrong only'),
      h('button', { class: 'primary', onClick: () => go('') }, 'Home')),
    list);
}
