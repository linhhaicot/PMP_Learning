import { h } from './dom.js';
import { go } from './router.js';
import { barRow } from './bars.js';
import { MEDIUM_MIN, MEDIUM_MAX } from '../config.js';

const PHASE_LABEL = {
  foundation: 'Foundation: learn vocabulary, practise by domain',
  consolidate: 'Consolidate: mixed sets and wrong answers',
  final: 'Final days: review only, no new material',
  exam: 'Exam day. Good luck!',
  past: 'The exam date has passed. Set a new date in Settings.',
};

// Card with the countdown and today's goals. `launchWith` starts a session (it confirms discarding an unfinished one).
export function todayCard({ plan, done, launchWith }) {
  const { daysLeft, phase, targets, warnings } = plan;
  const goal = (label, doneN, target, onClick, action) => h('div', { class: 'row' },
    h('span', {}, `${doneN >= target && target > 0 ? '✓ ' : ''}${label}: ${doneN} / ${target}`),
    target > 0 ? h('button', { onClick }, action) : null);

  const questionAction = () => {
    const n = targets.questions;
    return n >= MEDIUM_MIN
      ? launchWith({ type: 'medium', count: Math.min(n, MEDIUM_MAX) })
      : launchWith({ type: 'quick' });
  };

  return h('div', { class: 'card' },
    h('h2', {}, phase === 'past' ? 'Exam date passed' : phase === 'exam' ? 'Exam day' : `${daysLeft} day(s) to the exam`),
    h('span', { class: 'muted' }, PHASE_LABEL[phase]),
    phase === 'past' || phase === 'exam' ? null : h('div', {},
      goal('Words', done.vocab, targets.vocab, () => go('vocab/learn/0-1-2'), 'Learn'),
      goal('Key words from mistakes', done.keywords ?? 0, targets.keywords ?? 0, () => go('vocab/learn/0-1-2/focus'), 'Learn'),
      goal('Questions', done.questions, targets.questions, questionAction, 'Practise'),
      targets.mock ? h('div', { class: 'row' }, h('span', {}, 'Mock exam suggested today'),
        h('button', { onClick: () => launchWith({ type: 'mock' }) }, 'Start mock')) : null),
    ...warnings.map((w) => h('span', { class: 'warn' }, w)));
}

export function progressBars(vocabSum, questionSum) {
  return [
    barRow('Words mastered', vocabSum.masteredPct, `${vocabSum.masteredPct}% (${vocabSum.counts[3]}/${vocabSum.total})`),
    barRow('Questions mastered', questionSum.masteredPct, `${questionSum.masteredPct}% (${questionSum.mastered}/${questionSum.total})`),
    barRow('Questions seen', questionSum.seenPct, `${questionSum.seenPct}% (${questionSum.seen}/${questionSum.total})`),
  ];
}
