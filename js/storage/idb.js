const DB_NAME = 'pmp-practice';
const DB_VERSION = 1;
const ACTIVE_KEY = 'activeSession';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('attempts', { keyPath: 'id' });
      db.createObjectStore('answers', { autoIncrement: true });
      db.createObjectStore('stats', { keyPath: 'id' });
      db.createObjectStore('meta', { keyPath: 'key' });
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

  async function getStats() {
    const out = {};
    for (const { id, ...stat } of await readAll('stats')) out[id] = stat;
    return out;
  }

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
    async getActiveSession() {
      const row = await reqResult(db.transaction('meta').objectStore('meta').get(ACTIVE_KEY));
      return row ? row.value : null;
    },
    saveActiveSession: (s) => write('meta', (tx) => tx.objectStore('meta').put({ key: ACTIVE_KEY, value: s })),
    clearActiveSession: () => write('meta', (tx) => tx.objectStore('meta').delete(ACTIVE_KEY)),
    async exportAll() {
      return { attempts: await readAll('attempts'), answers: await readAll('answers'), stats: await getStats() };
    },
    importAll: (d) => write(['attempts', 'answers', 'stats'], (tx) => {
      const a = tx.objectStore('attempts');
      const n = tx.objectStore('answers');
      const s = tx.objectStore('stats');
      a.clear(); n.clear(); s.clear();
      d.attempts.forEach((x) => a.put(x));
      d.answers.forEach((x) => n.add(x));
      for (const [id, stat] of Object.entries(d.stats)) s.put({ ...stat, id });
    }),
    clearAll: () => write(['attempts', 'answers', 'stats', 'meta'], (tx) => {
      for (const name of ['attempts', 'answers', 'stats', 'meta']) tx.objectStore(name).clear();
    }),
  };
}
