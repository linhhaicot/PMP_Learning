import { h, mount } from './dom.js';
import { go } from './router.js';
import { launch } from './launch.js';
import { DOMAINS, DOMAIN_LABELS, SESSION_TYPES, MEDIUM_MIN, MEDIUM_MAX } from '../config.js';
import { countTags, visibleTags } from '../logic/tags.js';
import { computeStreak, dayKey } from '../logic/stats.js';
import { needsReview } from '../logic/mastery.js';
import { progress } from '../logic/session.js';
import { installState, promptInstall, onInstallChange } from '../pwa.js';
import { todayCard, progressBars } from './today.js';
import { vocabSummary, questionSummary } from '../logic/progress-summary.js';
import { planForToday, doneToday, DEFAULT_EXAM_DATE } from '../plan/plan.js';
import { readLocal } from './local.js';
import { focusWords } from '../vocab/focus.js';

const TYPE_ORDER = ['quick', 'medium', 'long', 'mock'];

export async function homeScreen(ctx) {
  const [stats, attempts, vocabProgress] = await Promise.all([ctx.storage.getStats(), ctx.storage.listAttempts(), ctx.storage.getVocabProgress()]);
  let active = await ctx.storage.getActiveSession();
  const state = { type: 'quick', medium: MEDIUM_MIN, domains: new Set(), tags: new Set() };
  const root = h('div', { class: 'screen' });
  const installSlot = h('div');

  const now = Date.now();
  const streak = computeStreak(attempts.map((a) => a.finishedAt), now);
  const today = attempts.filter((a) => dayKey(a.finishedAt) === dayKey(now)).length;
  const reviewCount = ctx.questions.filter((q) => needsReview(stats[q.id])).length;

  const tagCounts = countTags(ctx.questions);
  state.tagsExpanded = false;

  const confirmDiscard = () => !active || confirm('Discard your unfinished session and start a new one?');

  async function start() {
    if (!confirmDiscard()) return;
    await launch(ctx, {
      type: state.type,
      filter: { domains: [...state.domains], tags: [...state.tags] },
      count: state.type === 'medium' ? state.medium : undefined,
    });
  }

  async function launchWith(opts) {
    if (!confirmDiscard()) return;
    await launch(ctx, opts);
  }

  const examDate = readLocal('examDate') || DEFAULT_EXAM_DATE;
  // Words met in wrong questions; ones mastered today still count so the goal does not vanish as you learn.
  let focusIds = [];
  let focusTotal = 0;
  try {
    focusIds = focusWords(ctx.vocab, ctx.questions, stats, vocabProgress, Infinity, 4).map((w) => w.id);
    const seenToday = (id) => vocabProgress[id]?.lastSeen && dayKey(vocabProgress[id].lastSeen) === dayKey(now);
    focusTotal = focusIds.filter((id) => (vocabProgress[id]?.level ?? 0) < 3 || seenToday(id)).length;
  } catch { /* the plan still works without key words */ }
  const plan = planForToday({ today: now, examDate, vocab: ctx.vocab, questions: ctx.questions, vocabProgress, stats, focusTotal });
  const done = doneToday({ attempts, vocabProgress, now, focusIds });
  const vSum = vocabSummary(ctx.vocab, vocabProgress);
  const qSum = questionSummary(ctx.questions, stats);

  async function startReview() {
    if (!confirmDiscard()) return;
    await launch(ctx, { type: 'review' });
  }

  function chip(label, count, set, key) {
    return h('button', {
      class: 'chip' + (set.has(key) ? ' on' : ''),
      onClick: () => { set.has(key) ? set.delete(key) : set.add(key); draw(); },
    }, `${label} (${count})`);
  }

  function drawInstall() {
    const s = installState();
    mount(installSlot,
      s === 'available' ? h('div', { class: 'card' }, h('button', { class: 'primary', onClick: promptInstall }, 'Install app')) : null,
      s === 'ios' ? h('div', { class: 'card muted' }, 'To install: tap Share, then "Add to Home Screen".') : null);
  }

  function draw() {
    const total = ctx.questions.length;
    const tagView = visibleTags(tagCounts, { expanded: state.tagsExpanded, selected: state.tags });
    mount(root,
      ctx.persistent ? null : h('div', { class: 'warn' }, 'Progress will not be saved on this device (storage unavailable).'),
      active ? h('div', { class: 'card' },
        h('strong', {}, `Unfinished: ${SESSION_TYPES[active.type]?.label ?? active.type}`),
        h('span', { class: 'muted' }, `${progress(active).answered} / ${active.questionIds.length} answered`),
        h('div', { class: 'row' },
          h('button', { class: 'primary', onClick: () => go(active.mode === 'exam' ? 'exam' : 'quiz') }, 'Resume'),
          h('button', { onClick: async () => { await ctx.storage.clearActiveSession(); active = null; draw(); } }, 'Discard'))) : null,
      todayCard({ plan, done, launchWith }),
      h('div', { class: 'card' }, h('h2', {}, 'Progress'), ...progressBars(vSum, qSum)),
      h('div', { class: 'card' },
        h('h2', {}, 'Session'),
        h('div', { class: 'row' }, TYPE_ORDER.map((t) => h('button', {
          class: 'chip' + (state.type === t ? ' on' : ''),
          onClick: () => { state.type = t; draw(); },
        }, SESSION_TYPES[t].label))),
        state.type === 'medium' ? h('label', {},
          `Questions: ${state.medium} `,
          h('input', {
            type: 'range', min: MEDIUM_MIN, max: MEDIUM_MAX, value: state.medium,
            onInput: (e) => { state.medium = Number(e.target.value); e.target.parentElement.firstChild.textContent = `Questions: ${state.medium} `; },
          })) : null,
        state.type === 'mock' ? h('p', { class: 'muted' }, `${SESSION_TYPES.mock.minutes} minutes. No feedback until you submit.`) : null),
      h('div', { class: 'card' },
        h('h2', {}, `Topics (${state.domains.size + state.tags.size === 0 ? 'all' : 'selected'})`),
        h('div', { class: 'row' }, DOMAINS.map((d) => chip(DOMAIN_LABELS[d], ctx.questions.filter((q) => q.domain === d).length, state.domains, d))),
        h('div', { class: 'row' },
          tagView.tags.map((t) => chip(t, tagCounts[t], state.tags, t)),
          tagView.canToggle ? h('button', {
            class: 'link',
            onClick: () => { state.tagsExpanded = !state.tagsExpanded; draw(); },
          }, state.tagsExpanded ? 'Show fewer' : `Show more (${tagView.moreCount})`) : null),
        h('span', { class: 'muted' }, `${total} questions in the bank`)),
      h('button', { class: 'primary', onClick: start }, 'Start'),
      h('button', { disabled: reviewCount === 0, onClick: startReview }, `Review wrong answers (${reviewCount})`),
      h('p', { class: 'muted' }, `Streak: ${streak} day(s) · Sessions today: ${today}`),
      installSlot);
    drawInstall();
  }

  ctx.cleanups.push(onInstallChange(drawInstall));
  draw();
  return root;
}
