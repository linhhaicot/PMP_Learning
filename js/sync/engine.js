import { mergeMaps, mergeAttempts, mergeSettings } from './merge.js';

const size = (o) => Object.keys(o).length;

// One full sync pass. `remote` has pull() -> { vocab, stats, attempts, settings } and push({ vocab, stats, attempts, settings }).
// `settings` has get() and set(value). Use the RAW storage here (not the one with sync hooks) to avoid sync loops.
export async function runSync({ storage, remote, settings }) {
  const [lv, ls, la] = await Promise.all([storage.getVocabProgress(), storage.getStats(), storage.listAttempts()]);
  const r = await remote.pull();
  const v = mergeMaps(lv, r.vocab ?? {});
  const s = mergeMaps(ls, r.stats ?? {});
  const a = mergeAttempts(la, r.attempts ?? []);
  const set = mergeSettings(settings.get(), r.settings ?? null);

  if (size(v.pull)) await storage.putVocabProgress(v.pull);
  if (size(s.pull)) await storage.putStats(s.pull);
  for (const attempt of a.pull) await storage.saveAttempt(attempt);
  if (set.pull) settings.set(set.winner);

  const pushed = { vocab: v.push, stats: s.push, attempts: a.push, settings: set.push ? set.winner : null };
  if (size(pushed.vocab) || size(pushed.stats) || pushed.attempts.length || pushed.settings) await remote.push(pushed);

  return {
    pulled: size(v.pull) + size(s.pull) + a.pull.length + (set.pull ? 1 : 0),
    pushed: size(v.push) + size(s.push) + a.push.length + (set.push ? 1 : 0),
  };
}

// Debounced runner: schedule() many times, run once. A schedule() during a run triggers one more run afterwards.
export function createScheduler(run, { delayMs = 5000, setTimer = setTimeout, clearTimer = clearTimeout, onError = () => {} } = {}) {
  let timer = null;
  let running = false;
  let again = false;

  async function runNow() {
    if (running) { again = true; return; }
    running = true;
    try {
      await run();
    } catch (e) {
      onError(e);
    } finally {
      running = false;
    }
    if (again) { again = false; schedule(); }
  }
  function schedule() {
    clearTimer(timer);
    timer = setTimer(() => { timer = null; runNow(); }, delayMs);
  }
  return { schedule, runNow };
}

// Wrap a storage so that writes of syncable data call onWrite(). Reads and the session pass through.
export function withSyncHooks(storage, onWrite) {
  const wrap = (fn) => async (...args) => {
    const result = await fn(...args);
    try { onWrite(); } catch { /* never let sync break a write */ }
    return result;
  };
  return {
    ...storage,
    saveAttempt: wrap(storage.saveAttempt),
    putStats: wrap(storage.putStats),
    putVocabProgress: wrap(storage.putVocabProgress),
    importAll: wrap(storage.importAll),
  };
}
