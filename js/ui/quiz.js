import { h, mount } from './dom.js';
import { go } from './router.js';
import { renderQuestion } from './questionView.js';
import { resumeSession } from './launch.js';
import { answer, next, progress } from '../logic/session.js';
import { finalizeAttempt } from '../logic/progress.js';
import { keyTermsFor } from './keyTerms.js';

export async function quizScreen(ctx) {
  let session = await resumeSession(ctx, 'practice');
  if (!session) { go(''); return h('div'); }
  const termsOf = await keyTermsFor(ctx);
  const root = h('div', { class: 'screen' });
  const save = () => ctx.storage.saveActiveSession(session);

  let busy = false;
  async function onNext(e) {
    if (busy) return;
    busy = true;
    if (e?.currentTarget) e.currentTarget.disabled = true;
    if (session.index < session.questionIds.length - 1) {
      try {
        session = next(session);
        await save();
        draw();
      } finally {
        busy = false;
      }
      return;
    }
    try {
      const { attempt } = await finalizeAttempt(ctx.storage, session, ctx.byId, Date.now());
      go('result/' + attempt.id); // busy stays set until navigation
    } catch (err) {
      busy = false;
      draw();
      ctx.toast('Could not save the result: ' + err.message);
    }
  }

  function draw() {
    const qid = session.questionIds[session.index];
    const q = ctx.byId[qid];
    const chosen = session.answers[qid];
    const answered = chosen !== undefined;
    const last = session.index === session.questionIds.length - 1;
    mount(root,
      h('header', { class: 'bar' },
        h('button', { class: 'link', onClick: () => go('') }, '← Exit'),
        h('span', {}, `${session.index + 1} / ${session.questionIds.length}`)),
      h('progress', { max: session.questionIds.length, value: progress(session).answered }),
      renderQuestion({
        q, chosen, reveal: answered, terms: answered ? termsOf(q) : null,
        onChoose: async (key) => { session = answer(session, qid, key); await save(); draw(); },
      }),
      answered ? h('button', { class: 'primary', onClick: onNext }, last ? 'Finish' : 'Next') : null);
  }

  draw();
  return root;
}
