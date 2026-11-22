import { h, mount } from './dom.js';
import { go } from './router.js';
import { renderQuestion } from './questionView.js';
import { resumeSession } from './launch.js';
import { answer, goTo, next, prev, toggleMark, submit, remainingMs, progress } from '../logic/session.js';
import { finalizeAttempt } from '../logic/progress.js';

const pad = (n) => String(n).padStart(2, '0');
function fmt(ms) {
  const s = Math.ceil(ms / 1000);
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export async function examScreen(ctx) {
  let session = await resumeSession(ctx, 'exam');
  if (!session) { go(''); return h('div'); }
  const root = h('div', { class: 'screen' });
  const save = () => ctx.storage.saveActiveSession(session);
  let timerEl = null;
  let finishing = false;

  async function finish() {
    if (finishing) return;
    finishing = true;
    clearInterval(timer);
    session = submit(session, Date.now());
    try {
      const { attempt } = await finalizeAttempt(ctx.storage, session, ctx.byId, Date.now());
      go('result/' + attempt.id);
    } catch (e) {
      finishing = false;
      timer = setInterval(tick, 1000);
      ctx.toast('Could not save the result: ' + e.message);
    }
  }

  function tick() {
    const left = remainingMs(session, Date.now());
    if (timerEl) timerEl.textContent = fmt(left);
    if (left === 0) finish();
  }

  let timer = setInterval(tick, 1000);
  ctx.cleanups.push(() => clearInterval(timer));

  const update = async (fn) => { session = fn(session); await save(); draw(); };

  function onSubmit() {
    const unanswered = session.questionIds.length - progress(session).answered;
    if (confirm(`Submit the exam now? ${unanswered} question(s) unanswered.`)) finish();
  }

  function draw() {
    const ids = session.questionIds;
    const qid = ids[session.index];
    timerEl = h('span', { class: 'timer' }, fmt(remainingMs(session, Date.now())));
    const palette = h('div', { class: 'palette' }, ids.map((id, i) => h('button', {
      class: ['pal', i === session.index ? 'cur' : '', session.answers[id] !== undefined ? 'done' : '', session.marked[id] ? 'flag' : '']
        .filter(Boolean).join(' '),
      onClick: () => update((s) => goTo(s, i)),
    }, i + 1)));

    mount(root,
      h('header', { class: 'bar' },
        h('button', { class: 'link', onClick: () => go('') }, '← Pause (clock keeps running)'),
        timerEl),
      h('p', { class: 'muted' }, `Question ${session.index + 1} of ${ids.length} · answered ${progress(session).answered}`),
      renderQuestion({
        q: ctx.byId[qid], chosen: session.answers[qid], reveal: false,
        onChoose: (key) => update((s) => answer(s, qid, key)),
      }),
      h('div', { class: 'row' },
        h('button', { onClick: () => update(prev) }, 'Previous'),
        h('button', { onClick: () => update((s) => toggleMark(s, qid)) }, session.marked[qid] ? 'Unflag' : 'Flag for review'),
        h('button', { onClick: () => update(next) }, 'Next')),
      h('details', {}, h('summary', {}, 'Question list'), palette),
      h('button', { class: 'primary', onClick: onSubmit }, 'Submit exam'));
  }

  draw();
  tick(); // handles resuming after the deadline has passed
  return root;
}
