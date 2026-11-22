import { h, mount } from './dom.js';
import { go } from './router.js';
import { renderQuestion } from './questionView.js';
import { resumeSession } from './launch.js';
import { answer, next, progress } from '../logic/session.js';
import { finalizeAttempt } from '../logic/progress.js';

export async function quizScreen(ctx) {
  let session = await resumeSession(ctx, 'practice');
  if (!session) { go(''); return h('div'); }
  const root = h('div', { class: 'screen' });
  const save = () => ctx.storage.saveActiveSession(session);

  async function onNext() {
    if (session.index < session.questionIds.length - 1) {
      session = next(session);
      await save();
      draw();
      return;
    }
    const { attempt } = await finalizeAttempt(ctx.storage, session, ctx.byId, Date.now());
    go('result/' + attempt.id);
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
        q, chosen, reveal: answered,
        onChoose: async (key) => { session = answer(session, qid, key); await save(); draw(); },
      }),
      answered ? h('button', { class: 'primary', onClick: onNext }, last ? 'Finish' : 'Next') : null);
  }

  draw();
  return root;
}
