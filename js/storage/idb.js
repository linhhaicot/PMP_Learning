const DB_NAME = 'pmp-practice';
const DB_VERSION = 2;
const ACTIVE_KEY = 'activeSession';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const missing = (name) => !db.objectStoreNames.contains(name);
      if (missing('attempts')) db.createObjectStore('attempts', { keyPath: 'id' });
      if (missing('answers')) db.createObjectStore('answers', { autoIncrement: true });
      if (missing('stats')) db.createObjectStore('stats', { keyPath: 'id' });
      if (missing('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      if (missing('vocab')) db.createObjectStore('vocab', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const txDone = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error);
});
const reqResult = (r) => new Promise((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});

export async function createIdbStorage() {
  const db = await openDb();
  const readAll = (store) => reqResult(db.transaction(store).objectStore(store).getAll());

  async function readMap(store) {
    const out = {};
    for (const { id, ...rest } of await readAll(store)) out[id] = rest;
    return out;
  }
  const getStats = () => readMap('stats');
  const getVocabProgress = () => readMap('vocab');

  async function write(stores, fn) {
    const tx = db.transaction(stores, 'readwrite');
    const done = txDone(tx);
    try {
      fn(tx);
    } catch (e) {
      try { tx.abort(); } catch { /* already finished */ }
      done.catch(() => {});
      throw e;
    }
    await done;
  }

  return {
    saveAttempt: (a) => write('attempts', (tx) => tx.objectStore('attempts').put(a)),
    listAttempts: () => readAll('attempts'),
    saveAnswers: (list) => write('answers', (tx) => list.forEach((a) => tx.objectStore('answers').add(a))),
    listAnswers: () => readAll('answers'),
    getStats,
    putStats: (map) => write('stats', (tx) => {
      for (const [id, stat] of Object.entries(map)) tx.objectStore('stats').put({ ...stat, id });
    }),
    getVocabProgress,
    putVocabProgress: (map) => write('vocab', (tx) => {
      for (const [id, p] of Object.entries(map)) tx.objectStore('vocab').put({ ...p, id });
    }),
    async getActiveSession() {
      const row = await reqResult(db.transaction('meta').objectStore('meta').get(ACTIVE_KEY));
      return row ? row.value : null;
    },
    saveActiveSession: (s) => write('meta', (tx) => tx.objectStore('meta').put({ key: ACTIVE_KEY, value: s })),
    clearActiveSession: () => write('meta', (tx) => tx.objectStore('meta').delete(ACTIVE_KEY)),
    async exportAll() {
      return { attempts: await readAll('attempts'), answers: await readAll('answers'), stats: await getStats(), vocab: await getVocabProgress() };
    },
    importAll: (d) => write(['attempts', 'answers', 'stats', 'vocab'], (tx) => {
      const a = tx.objectStore('attempts');
      const n = tx.objectStore('answers');
      const s = tx.objectStore('stats');
      const v = tx.objectStore('vocab');
      a.clear(); n.clear(); s.clear(); v.clear();
      d.attempts.forEach((x) => a.put(x));
      d.answers.forEach((x) => n.add(x));
      for (const [id, stat] of Object.entries(d.stats)) s.put({ ...stat, id });
      for (const [id, p] of Object.entries(d.vocab ?? {})) v.put({ ...p, id });
    }),
    clearAll: () => write(['attempts', 'answers', 'stats', 'vocab', 'meta'], (tx) => {
      for (const name of ['attempts', 'answers', 'stats', 'vocab', 'meta']) tx.objectStore(name).clear();
    }),
  };
}
