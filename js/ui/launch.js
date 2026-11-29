import { selectQuestions, selectWrongReview } from '../logic/selector.js';
import { createSession } from '../logic/session.js';
import { SESSION_TYPES, REVIEW_SESSION_SIZE } from '../config.js';
import { go } from './router.js';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function launch(ctx, { type, filter = {}, count }) {
  const def = SESSION_TYPES[type];
  const stats = await ctx.storage.getStats();
  const sel = type === 'review'
    ? selectWrongReview(ctx.questions, stats, REVIEW_SESSION_SIZE)
    : selectQuestions(ctx.questions, stats, filter, count ?? def.count);
  if (!sel.questions.length) { ctx.toast('No questions match your selection.'); return; }
  if (sel.shortfall && type !== 'review') {
    ctx.toast(`Only ${sel.questions.length} question(s) available — starting with those.`);
  }
  const session = createSession({
    id: newId(), type, mode: def.mode, filter,
    questionIds: sel.questions.map((q) => q.id),
    startedAt: Date.now(),
    minutes: def.minutes ?? null,
  });
  await ctx.storage.saveActiveSession(session);
  go(def.mode === 'exam' ? 'exam' : 'quiz');
}

export async function resumeSession(ctx, mode) {
  const s = await ctx.storage.getActiveSession();
  if (!s || s.mode !== mode) return null;
  s.questionIds = s.questionIds.filter((id) => ctx.byId[id]);
  if (!s.questionIds.length) { await ctx.storage.clearActiveSession(); return null; }
  s.index = Math.min(s.index, s.questionIds.length - 1);
  return s;
}

// Start a practice session on specific questions (from vocabulary links). Confirms before discarding an unfinished session.
export async function launchQuestions(ctx, ids) {
  const valid = ids.filter((id) => ctx.byId[id]);
  if (!valid.length) { ctx.toast('No linked questions for this selection.'); return; }
  const active = await ctx.storage.getActiveSession();
  if (active && !confirm('Discard your unfinished session and start a new one?')) return;
  const session = createSession({
    id: newId(), type: 'quick', mode: 'practice', filter: {},
    questionIds: valid, startedAt: Date.now(), minutes: null,
  });
  await ctx.storage.saveActiveSession(session);
  go('quiz');
}
