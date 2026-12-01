import { firebaseConfig } from './firebase-config.js';
import { runSync, createScheduler } from './engine.js';
import { readLocal, writeLocal } from '../ui/local.js';

const ON_KEY = 'syncOn';

// Exam date is the only setting that syncs; it lives in localStorage (examDate + examDateAt).
export const examDateSettings = {
  get() {
    const examDate = readLocal('examDate');
    return examDate ? { examDate, updatedAt: Number(readLocal('examDateAt')) || 0 } : null;
  },
  set(v) {
    writeLocal('examDate', v.examDate);
    writeLocal('examDateAt', String(v.updatedAt ?? 0));
  },
};

// Sync service. State: 'off' (no config) | 'signed-out' | 'idle' | 'syncing' | 'error'.
// Everything is best effort: failures only change `state`/`error`, they never throw into the app.
export function createSync({ storage, toast = () => {}, config = firebaseConfig, loadAdapter, settings = examDateSettings, onPulled = () => {} }) {
  const listeners = new Set();
  const status = { state: config ? 'signed-out' : 'off', error: null, user: null, lastSync: null, lastResult: null };
  let remote = null;

  const set = (patch) => { Object.assign(status, patch); listeners.forEach((fn) => fn(status)); };
  const load = loadAdapter ?? (async () => (await import('./firebase.js')).createFirebaseRemote(config));

  async function perform() {
    if (!remote || !remote.user()) return;
    set({ state: 'syncing', error: null });
    const r = await runSync({ storage, remote, settings });
    set({ state: 'idle', lastSync: Date.now(), lastResult: r });
    if (r.pulled) onPulled(r);
  }
  const scheduler = createScheduler(perform, {
    onError: (e) => set({ state: 'error', error: e.message ?? String(e) }),
  });

  async function connect() {
    if (!config || remote) return;
    try {
      remote = await load();
    } catch (e) {
      set({ state: 'error', error: 'Sync unavailable: ' + (e.message ?? e) });
      return;
    }
    remote.onUser((user) => {
      set({ user: user ? (user.email ?? user.displayName ?? 'signed in') : null, state: user ? 'idle' : 'signed-out' });
      if (user) scheduler.runNow();
    });
  }

  return {
    status,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    schedule() { if (remote?.user()) scheduler.schedule(); },
    syncNow: () => scheduler.runNow(),
    // Start on boot: only reconnect when the user signed in before on this device.
    async start() {
      if (config && readLocal(ON_KEY) === '1') await connect();
      window.addEventListener('online', () => this.schedule());
      // Another device may have studied meanwhile: sync when the app comes back to the foreground and every 2 minutes while it is open.
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.schedule(); });
      setInterval(() => { if (!document.hidden) this.schedule(); }, 120000);
    },
    async signIn() {
      await connect();
      if (!remote) return;
      try {
        await remote.signIn();
        writeLocal(ON_KEY, '1');
      } catch (e) {
        set({ state: 'error', error: e.message ?? String(e) });
        toast('Sign-in failed: ' + (e.message ?? e));
      }
    },
    async signOut() {
      writeLocal(ON_KEY, '0');
      try { await remote?.signOut(); } catch { /* ignore */ }
      set({ user: null, state: config ? 'signed-out' : 'off' });
    },
    // Used by "Delete all progress" so the cloud copy does not come back on the next sync.
    async wipeRemote() {
      if (!remote?.user()) return;
      await remote.wipe();
    },
  };
}
