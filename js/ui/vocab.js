import { h, mount } from './dom.js';
import { go } from './router.js';
import { flashcardsScreen } from './flashcards.js';
import { learnScreen } from './learn.js';
import { LEVEL_LABELS, levelCounts } from '../vocab/levels.js';
import { vocabSummary } from '../logic/progress-summary.js';
import { barRow } from './bars.js';
import { filterWords, canLearn, DEFAULT_LEVELS, levelsParam, LEARN_MIN_WORDS } from '../vocab/deck.js';

// #/vocab, #/vocab/flashcards/<levels>, #/vocab/learn/<levels>
export function vocabRoute(ctx, params) {
  const [sub, levels] = params;
  if (sub === 'flashcards') return flashcardsScreen(ctx, levels);
  if (sub === 'learn') return learnScreen(ctx, levels);
  return vocabScreen(ctx);
}

export async function vocabScreen(ctx) {
  const words = ctx.vocab;
  if (!words.length) {
    return h('div', { class: 'screen' },
      h('div', { class: 'card' }, h('h2', {}, 'Vocabulary'), h('p', { class: 'muted' }, 'No vocabulary yet.')));
  }

  let progress = {};
  try {
    progress = await ctx.storage.getVocabProgress();
  } catch {
    ctx.toast('Could not read vocabulary progress.');
  }

  const levels = new Set(DEFAULT_LEVELS);
  const root = h('div', { class: 'screen' });

  function draw() {
    const counts = levelCounts(words, progress);
    const sum = vocabSummary(words, progress);
    const filtered = filterWords(words, progress, levels);
    const learnable = canLearn(words);
    mount(root,
      h('div', { class: 'card' },
        h('h2', {}, `Vocabulary (${words.length} words)`),
        barRow('Mastered', sum.masteredPct, `${sum.masteredPct}% (${sum.counts[3]}/${sum.total})`),
        barRow('Overall mastery', sum.masteryPct, `${sum.masteryPct}%`),
        h('div', { class: 'vbar' }, counts.map((n, i) => (n
          ? h('div', { class: `vseg level-${i}`, style: `flex:${n}`, title: `${LEVEL_LABELS[i]}: ${n}` })
          : null))),
        h('div', { class: 'row' }, LEVEL_LABELS.map((label, i) => h('button', {
          class: 'chip' + (levels.has(i) ? ' on' : ''),
          onClick: () => { levels.has(i) ? levels.delete(i) : levels.add(i); draw(); },
        }, `${label} (${counts[i]})`))),
        h('span', { class: 'muted' }, `${filtered.length} word(s) selected`)),
      h('button', {
        class: 'primary', disabled: filtered.length === 0,
        onClick: () => go(`vocab/flashcards/${levelsParam(levels)}`),
      }, 'Flashcards'),
      h('button', {
        disabled: filtered.length === 0 || !learnable,
        onClick: () => go(`vocab/learn/${levelsParam(levels)}`),
      }, 'Learn'),
      learnable ? null : h('p', { class: 'muted' }, `Learn needs at least ${LEARN_MIN_WORDS} words with different meanings.`));
  }

  draw();
  return root;
}
