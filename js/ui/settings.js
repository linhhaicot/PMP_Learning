import { h, mount } from './dom.js';
import { readLocal, writeLocal } from './local.js';
import { buildExport, parseImport } from '../logic/exportImport.js';
import { installState, promptInstall } from '../pwa.js';
import { EXPORT_REMINDER_DAYS } from '../config.js';
import { DEFAULT_EXAM_DATE } from '../plan/plan.js';

const DAY = 24 * 3600 * 1000;

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
              try {
                const data = await buildExport(ctx.storage, Date.now());
                download(`pmp-progress-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data));
                writeLocal('lastExportAt', String(Date.now()));
                ctx.toast('Progress exported.');
                draw();
              } catch (e) {
                ctx.toast('Export failed: ' + e.message);
              }
            },
          }, 'Export'),
          h('label', {}, 'Import: ', h('input', {
            type: 'file', accept: 'application/json,.json',
            onChange: async (e) => {
              const file = e.target.files[0];
              if (!file) return;
              const input = e.target;
              try {
                const parsed = parseImport(await file.text());
                if (!parsed.ok) { ctx.toast(parsed.error); return; }
                if (confirm('Importing replaces ALL current progress. Continue?')) {
                  await ctx.storage.importAll(parsed.data);
                  ctx.toast('Progress imported.');
                }
              } catch (err) {
                ctx.toast('Import failed: ' + err.message);
              } finally {
                input.value = '';
              }
            },
          })))),
      h('div', { class: 'card' },
        h('h2', {}, 'Exam date'),
        h('input', {
          type: 'date', value: readLocal('examDate') || DEFAULT_EXAM_DATE,
          onChange: (e) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
            writeLocal('examDate', e.target.value);
            writeLocal('examDateAt', String(Date.now()));
            ctx.toast('Exam date saved.');
          },
        })),
      h('div', { class: 'card' },
        h('h2', {}, 'Data'),
        h('button', {
          onClick: async () => {
            if (!confirm('Delete ALL progress and history? This cannot be undone.')) return;
            try {
              await ctx.storage.clearAll();
              ctx.toast('All progress deleted.');
            } catch (e) {
              ctx.toast('Delete failed: ' + e.message);
            }
          },
        }, 'Delete all progress')),
      inst === 'available' ? h('div', { class: 'card' }, h('button', { class: 'primary', onClick: promptInstall }, 'Install app')) : null,
      inst === 'ios' ? h('div', { class: 'card muted' }, 'To install: tap Share, then "Add to Home Screen".') : null,
      h('div', { class: 'card' },
        h('h2', {}, 'About'),
        h('span', { class: 'muted' }, `Question bank: ${ctx.questions.length} questions · ${ctx.vocab.length} vocabulary words · data version ${ctx.dataVersion}`),
        ...ctx.warnings.map((w) => h('span', { class: 'warn' }, w))));
  }

  draw();
  return root;
}
