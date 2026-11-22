import { h, mount } from './dom.js';
import { readLocal, writeLocal } from './local.js';
import { buildExport, parseImport } from '../logic/exportImport.js';
import { installState, promptInstall } from '../pwa.js';
import { EXPORT_REMINDER_DAYS } from '../config.js';

const DAY = 24 * 3600 * 1000;

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function settingsScreen(ctx) {
  const root = h('div', { class: 'screen' });

  function draw() {
    const last = Number(readLocal('lastExportAt')) || 0;
    const stale = !last || Date.now() - last > EXPORT_REMINDER_DAYS * DAY;
    const inst = installState();

    mount(root,
      ctx.persistent ? null : h('div', { class: 'warn' }, 'Storage is unavailable: progress will not be saved.'),
      stale ? h('div', { class: 'warn' }, last
        ? `Last backup was over ${EXPORT_REMINDER_DAYS} days ago. Export your progress.`
        : 'You have never exported your progress. Export a backup.') : null,
      h('div', { class: 'card' },
        h('h2', {}, 'Progress backup'),
        h('div', { class: 'row' },
          h('button', {
            class: 'primary',
            onClick: async () => {
              const data = await buildExport(ctx.storage, Date.now());
              download(`pmp-progress-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data));
              writeLocal('lastExportAt', String(Date.now()));
              ctx.toast('Progress exported.');
              draw();
            },
          }, 'Export'),
          h('label', {}, 'Import: ', h('input', {
            type: 'file', accept: 'application/json,.json',
            onChange: async (e) => {
              const file = e.target.files[0];
              if (!file) return;
              const parsed = parseImport(await file.text());
              if (!parsed.ok) { ctx.toast(parsed.error); e.target.value = ''; return; }
              if (confirm('Importing replaces ALL current progress. Continue?')) {
                await ctx.storage.importAll(parsed.data);
                ctx.toast('Progress imported.');
              }
              e.target.value = '';
            },
          })))),
      h('div', { class: 'card' },
        h('h2', {}, 'Data'),
        h('button', {
          onClick: async () => {
            if (confirm('Delete ALL progress and history? This cannot be undone.')) {
              await ctx.storage.clearAll();
              ctx.toast('All progress deleted.');
            }
          },
        }, 'Delete all progress')),
      inst === 'available' ? h('div', { class: 'card' }, h('button', { class: 'primary', onClick: promptInstall }, 'Install app')) : null,
      inst === 'ios' ? h('div', { class: 'card muted' }, 'To install: tap Share, then "Add to Home Screen".') : null,
      h('div', { class: 'card' },
        h('h2', {}, 'About'),
        h('span', { class: 'muted' }, `Question bank: ${ctx.questions.length} questions · data version ${ctx.dataVersion}`),
        ...ctx.warnings.map((w) => h('span', { class: 'warn' }, w))));
  }

  draw();
  return root;
}
