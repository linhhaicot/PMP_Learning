import { h, mount } from './dom.js';
import { go } from './router.js';
import { speakerButton } from './speak.js';
import { linkLine } from './linkInfo.js';
import { filterWordsByDomain } from '../vocab/links.js';
import { shuffle } from '../logic/selector.js';
import { filterWords, parseLevels } from '../vocab/deck.js';
import { applyFlashcardAnswer } from '../vocab/levels.js';

export async function flashcardsScreen(ctx, levelsParamValue, domain) {
  let progress = {};
  try {
    progress = await ctx.storage.getVocabProgress();
  } catch {
    ctx.toast('Could not read vocabulary progress.');
  }

  let deck = shuffle(filterWords(filterWordsByDomain(ctx.vocab, ctx.links, domain), progress, parseLevels(levelsParamValue)));
  if (!deck.length) {
    return h('div', { class: 'screen' },
      h('div', { class: 'card' },
        h('p', {}, 'No words match this selection.'),
        h('button', { class: 'primary', onClick: () => go('vocab') }, 'Back to Vocab')));
  }

  const root = h('div', { class: 'screen' });
  let index = 0;
  let flipped = false;
  let busy = false;
  let known = 0;
  let still = [];

  const flip = () => { flipped = !flipped; draw(); };

  async function answer(isKnown) {
    if (busy) return;
    busy = true;
    const word = deck[index];
    const updated = applyFlashcardAnswer(progress[word.id], isKnown, Date.now());
    progress = { ...progress, [word.id]: updated };
    if (isKnown) known++; else still.push(word);
    index++;
    flipped = false;
    busy = false;
    draw();
    try {
      await ctx.storage.putVocabProgress({ [word.id]: updated });
    } catch (e) {
      ctx.toast(`Could not save progress: ${e.message}`);
    }
  }

  function restartWith(list) {
    deck = shuffle(list);
    index = 0;
    flipped = false;
    known = 0;
    still = [];
    draw();
  }

  function drawSummary() {
    mount(root,
      h('div', { class: 'card' },
        h('h2', {}, 'Deck finished'),
        h('div', { class: 'big' }, `${known} / ${deck.length}`),
        h('span', {}, `Know ${known} · Still learning ${still.length}`)),
      still.length ? h('button', { class: 'primary', onClick: () => restartWith(still) }, 'Study the unknown ones') : null,
      h('button', { onClick: () => go('vocab') }, 'Back to Vocab'));
  }

  function draw() {
    if (index >= deck.length) { drawSummary(); return; }
    const word = deck[index];
    mount(root,
      h('header', { class: 'bar' },
        h('button', { class: 'link', onClick: () => go('vocab') }, '← Exit'),
        h('span', {}, `${index + 1} / ${deck.length}`)),
      h('progress', { max: deck.length, value: index }),
      h('div', {
        class: 'flash-card' + (flipped ? ' flipped' : ''),
        role: 'button', tabindex: '0',
        onClick: flip,
        onKeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } },
      },
      h('div', { class: flipped ? 'flash-term small' : 'flash-term' }, word.term),
      speakerButton(word.term),
      flipped ? h('div', { class: 'flash-meaning' }, word.meaning) : h('div', { class: 'muted' }, 'Tap the card to see the meaning'),
      flipped ? linkLine(ctx, word.id) : null),
      flipped ? h('div', { class: 'row' },
        h('button', { class: 'primary', onClick: () => answer(true) }, 'Know'),
        h('button', { onClick: () => answer(false) }, 'Still learning')) : null);
  }

  draw();
  return root;
}
