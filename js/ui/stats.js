import { h } from './dom.js';
import { DOMAINS, DOMAIN_LABELS } from '../config.js';
import { domainAccuracy, weeklyAccuracy, computeStreak } from '../logic/stats.js';

const barRow = (label, percent, sub) => {
  const w = Math.max(0, Math.min(100, Number(percent) || 0));
  return h('div', { class: 'barrow' },
    h('span', {}, label),
    h('div', { class: 'track' }, h('div', { class: 'fill', style: `width:${w}%` })),
    h('span', {}, sub));
};

export async function statsScreen(ctx) {
  const [attempts, answers] = await Promise.all([ctx.storage.listAttempts(), ctx.storage.listAnswers()]);
  const now = Date.now();
  const acc = domainAccuracy(answers);
  const weekly = weeklyAccuracy(attempts, now);
  const streak = computeStreak(attempts.map((a) => a.finishedAt), now);

  return h('div', { class: 'screen' },
    h('div', { class: 'card' },
      h('div', { class: 'big' }, `${streak} day streak`),
      h('span', { class: 'muted' }, `${attempts.length} session(s) completed`)),
    h('div', { class: 'card' },
      h('h2', {}, 'Accuracy by domain'),
      ...DOMAINS.map((d) => acc[d]
        ? barRow(DOMAIN_LABELS[d], acc[d].percent, `${acc[d].percent}% (${acc[d].correct}/${acc[d].total})`)
        : barRow(DOMAIN_LABELS[d], 0, 'no data'))),
    h('div', { class: 'card' },
      h('h2', {}, 'Last 6 weeks'),
      ...weekly.map((w) => barRow(
        w.weeksAgo === 0 ? 'This week' : `${w.weeksAgo}w ago`,
        w.percent,
        w.total ? `${w.percent}% (${w.total} q)` : '–'))));
}
