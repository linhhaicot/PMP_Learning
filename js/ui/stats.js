import { h } from './dom.js';
import { barRow } from './bars.js';
import { progressBars } from './today.js';
import { vocabSummary, questionSummary } from '../logic/progress-summary.js';
import { DOMAINS, DOMAIN_LABELS } from '../config.js';
import { domainAccuracy, weeklyAccuracy, computeStreak } from '../logic/stats.js';

export async function statsScreen(ctx) {
  const [attempts, answers, qStats, vProgress] = await Promise.all([ctx.storage.listAttempts(), ctx.storage.listAnswers(), ctx.storage.getStats(), ctx.storage.getVocabProgress()]);
  const qSum = questionSummary(ctx.questions, qStats);
  const vSum = vocabSummary(ctx.vocab, vProgress);
  const now = Date.now();
  const acc = domainAccuracy(answers);
  const weekly = weeklyAccuracy(attempts, now);
  const streak = computeStreak(attempts.map((a) => a.finishedAt), now);

  return h('div', { class: 'screen' },
    h('div', { class: 'card' },
      h('div', { class: 'big' }, `${streak} day streak`),
      h('span', { class: 'muted' }, `${attempts.length} session(s) completed`)),
    h('div', { class: 'card' },
      h('h2', {}, 'Progress'),
      ...progressBars(vSum, qSum),
      ...DOMAINS.map((d) => barRow(`${DOMAIN_LABELS[d]} mastered`, qSum.byDomain[d].masteredPct, `${qSum.byDomain[d].mastered}/${qSum.byDomain[d].total}`))),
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
