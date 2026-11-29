import { h, mount } from './dom.js';
import { go } from './router.js';
import { speakerButton } from './speak.js';
import { linkLine } from './linkInfo.js';
import { filterWordsByDomain } from '../vocab/links.js';
import { filterWords, buildLearnRound, buildLearnQuestion, canLearn, parseLevels, LEARN_MIN_WORDS } from '../vocab/deck.js';
import { applyLearnAnswer } from '../vocab/levels.js';
import { createRound, currentId, answerRound, isRoundDone, roundSummary } from '../vocab/round.js';

const LETTERS = 'ABCD';

export async function learnScreen(ctx, levelsParamValue, domain) {
  const back = () => go('vocab');
  if (!canLearn(ctx.vocab)) {
    return h('div', { class: 'screen' },
      h('div', { class: 'card' },
        h('p', {}, `Learn needs at least ${LEARN_MIN_WORDS} words with different meanings.`),
        h('button', { class: 'primary', onClick: back }, 'Back to Vocab')));
  }

  let progress = {};
  try {
    progress = await ctx.storage.getVocabProgress();
  } catch {
    ctx.toast('Could not read vocabulary progress.');
  }

  const levels = parseLevels(levelsParamValue);
  const byId = Object.fromEntries(ctx.vocab.map((w) => [w.id, w]));
  const root = h('div', { class: 'screen' });
  let round = null;
  let question = null;
  let chosenId = null;
  let finished = false;

  function nextQuestion() {
    const id = currentId(round);
    question = id === null ? null : buildLearnQuestion(byId[id], ctx.vocab);
    chosenId = null;
  }

  // Returns false when nothing in the selected levels is left to learn.
  function startRound() {
    const words = buildLearnRound(filterWords(filterWordsByDomain(ctx.vocab, ctx.links, domain), progress, levels), progress);
    if (!words.length) { round = null; return false; }
    round = createRound(words.map((w) => w.id));
    finished = false;
    nextQuestion();
    return true;
  }

  async function choose(optionId) {
    if (chosenId !== null || !question) return;
    chosenId = optionId;
    const { state, event } = answerRound(round, optionId === question.answerId);
    round = state;
    const updated = applyLearnAnswer(progress[event.id], event, Date.now());
    progress = { ...progress, [event.id]: updated };
    draw();
    try {
      await ctx.storage.putVocabProgress({ [event.id]: updated });
    } catch (e) {
      ctx.toast(`Could not save progress: ${e.message}`);
    }
  }

  function onNext() {
    if (isRoundDone(round)) { finished = true; draw(); return; }
    nextQuestion();
    draw();
  }

  function drawEmpty() {
    mount(root,
      h('div', { class: 'card' },
        h('p', {}, 'No words left in this selection.'),
        h('button', { class: 'primary', onClick: back }, 'Back to Vocab')));
  }

  function drawSummary() {
    const s = roundSummary(round);
    mount(root,
      h('div', { class: 'card' },
        h('h2', {}, 'Round finished'),
        h('div', { class: 'big' }, `${s.firstTryCorrect} / ${s.total}`),
        h('span', {}, 'correct on the first try')),
      h('button', { class: 'primary', onClick: () => { if (startRound()) draw(); else drawEmpty(); } }, 'Next round'),
      h('button', { onClick: back }, 'Back to Vocab'));
  }

  function draw() {
    if (!round) { drawEmpty(); return; }
    if (finished) { drawSummary(); return; }
    const answered = chosenId !== null;
    const correct = answered && chosenId === question.answerId;
    const done = round.total - new Set(round.queue).size;
    const options = question.options.map((o, i) => {
      const cls = ['option'];
      if (answered && o.id === question.answerId) cls.push('correct');
      if (answered && o.id === chosenId && o.id !== question.answerId) cls.push('wrong');
      return h('button', { class: cls.join(' '), disabled: answered, onClick: () => choose(o.id) },
        h('span', { class: 'key' }, LETTERS[i]), h('span', {}, o.meaning));
    });
    mount(root,
      h('header', { class: 'bar' },
        h('button', { class: 'link', onClick: back }, '← Exit'),
        h('span', {}, `${done} / ${round.total}`)),
      h('progress', { max: round.total, value: done }),
      h('div', { class: 'card' },
        h('div', { class: 'flash-term' }, question.term),
        speakerButton(question.term)),
      h('div', { class: 'options' }, options),
      answered ? h('div', { class: correct ? 'banner ok' : 'banner bad' },
        correct ? 'Correct' : `Incorrect — ${byId[question.wordId].meaning}`) : null,
      answered ? linkLine(ctx, question.wordId) : null,
      answered ? h('button', { class: 'primary', onClick: onNext }, isRoundDone(round) ? 'Finish round' : 'Next') : null);
  }

  if (startRound()) draw(); else drawEmpty();
  return root;
}
