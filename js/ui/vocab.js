import { h, mount } from './dom.js';
import { go } from './router.js';
import { flashcardsScreen } from './flashcards.js';
import { learnScreen } from './learn.js';
import { LEVEL_LABELS, levelCounts } from '../vocab/levels.js';
import { vocabSummary } from '../logic/progress-summary.js';
import { barRow } from './bars.js';
import { launchQuestions } from './launch.js';
import { DOMAINS, DOMAIN_LABELS } from '../config.js';
import { filterWordsByDomain, weakQuestionIds } from '../vocab/links.js';
import { filterWords, canLearn, DEFAULT_LEVELS, levelsParam, LEARN_MIN_WORDS } from '../vocab/deck.js';

// #/vocab, #/vocab/flashcards/<levels>[/<domain>], #/vocab/learn/<levels>[/<domain>]
export function vocabRoute(ctx, params) {
  const [sub, levels, domain] = params;
  if (sub === 'flashcards') return flashcardsScreen(ctx, levels, domain);
  if (sub === 'learn') return learnScreen(ctx, levels, domain);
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
  const hasLinks = Object.keys(ctx.links?.words ?? {}).length > 0;
  let domain = '';
  let openPattern = null;
  const root = h('div', { class: 'screen' });

  function draw() {
    const scoped = filterWordsByDomain(words, ctx.links, domain);
    const counts = levelCounts(scoped, progress);
    const sum = vocabSummary(words, progress);
    const filtered = filterWords(scoped, progress, levels);
    const weakIds = hasLinks ? weakQuestionIds(words, ctx.links, progress) : [];
    const patterns = (ctx.links?.patterns ?? []).filter((p) => p.questionIds.length);
    const learnable = canLearn(scoped);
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
        hasLinks ? h('div', { class: 'row' }, [['', 'All domains'], ...DOMAINS.map((d) => [d, DOMAIN_LABELS[d]])].map(([key, label]) => h('button', {
          class: 'chip' + (domain === key ? ' on' : ''),
          onClick: () => { domain = key; draw(); },
        }, label))) : null,
        h('span', { class: 'muted' }, `${filtered.length} word(s) selected`)),
      h('button', {
        class: 'primary', disabled: filtered.length === 0,
        onClick: () => go(`vocab/flashcards/${levelsParam(levels)}${domain ? '/' + domain : ''}`),
      }, 'Flashcards'),
      h('button', {
        disabled: filtered.length === 0 || !learnable,
        onClick: () => go(`vocab/learn/${levelsParam(levels)}${domain ? '/' + domain : ''}`),
      }, 'Learn'),
      learnable ? null : h('p', { class: 'muted' }, `Learn needs at least ${LEARN_MIN_WORDS} words with different meanings.`),
      hasLinks ? h('div', { class: 'card' },
        h('h2', {}, 'Link to practice'),
        h('button', {
          disabled: weakIds.length === 0,
          onClick: () => launchQuestions(ctx, weakIds.slice(0, 20)),
        }, `Practice questions with my weak words (${weakIds.length})`)) : null,
      patterns.length ? h('div', { class: 'card' },
        h('h2', {}, 'Common question patterns'),
        ...patterns.map((p) => h('div', {},
          h('button', { class: 'link', onClick: () => { openPattern = openPattern === p.id ? null : p.id; draw(); } }, p.pattern),
          openPattern === p.id ? h('div', {},
            h('p', {}, p.tip),
            h('button', { onClick: () => launchQuestions(ctx, p.questionIds) }, `Practise (${p.questionIds.length})`)) : null))) : null);
  }

  draw();
  return root;
}
