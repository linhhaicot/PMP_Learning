import { createStorage } from './storage/index.js';
import { loadBank, loadVocab, loadVocabLinks } from './data/loader.js';
import { h, mount } from './ui/dom.js';
import { startRouter } from './ui/router.js';
import { homeScreen } from './ui/home.js';
import { quizScreen } from './ui/quiz.js';
import { examScreen } from './ui/exam.js';
import { resultScreen } from './ui/result.js';
import { statsScreen } from './ui/stats.js';
import { settingsScreen } from './ui/settings.js';
import { vocabRoute } from './ui/vocab.js';
import { setupPwa } from './pwa.js';

function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 4000);
}

function showUpdate(apply) {
  document.body.append(h('div', { class: 'update' }, 'New version available.', h('button', { onClick: apply }, 'Reload')));
}

const routes = {
  home: homeScreen,
  vocab: vocabRoute,
  quiz: quizScreen,
  exam: examScreen,
  result: resultScreen,
  stats: statsScreen,
  settings: settingsScreen,
};

async function boot() {
  const root = document.getElementById('app');
  setupPwa({ onUpdate: showUpdate });
  const { storage, persistent } = await createStorage();
  navigator.storage?.persist?.()?.catch(() => {});

  let bank;
  try {
    bank = await loadBank();
  } catch {
    mount(root, h('p', { class: 'error' }, 'Could not load the questions. Connect to the internet once so the app can download them.'));
    return;
  }

  const vocab = await loadVocab(); // never throws: problems come back as warnings

  const vlinks = await loadVocabLinks(vocab.words, bank.questions); // optional, never throws

  const ctx = {
    storage, persistent, toast, showUpdate,
    questions: bank.questions,
    byId: Object.fromEntries(bank.questions.map((q) => [q.id, q])),
    vocab: vocab.words,
    links: vlinks.links,
    warnings: [...bank.warnings, ...vocab.warnings, ...vlinks.warnings],
    dataVersion: bank.dataVersion,
    cleanups: [],
  };
  if (ctx.warnings.length) toast('Some data files failed to load (see Settings).');
  await startRouter(ctx, routes, root);
}

boot();
