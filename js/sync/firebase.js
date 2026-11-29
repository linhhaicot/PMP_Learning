// Firebase adapter: Google sign-in + Firestore. Loaded lazily (see index.js) so the app never depends on it.
// Data lives under users/{uid}: vocab/{wordId}, stats/{questionId}, attempts/{id}, meta/settings.
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const CHUNK = 400; // Firestore batches allow 500 writes

export async function createFirebaseRemote(config) {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(config);
  const a = auth.getAuth(app);
  const db = fs.getFirestore(app);
  const base = () => {
    if (!a.currentUser) throw new Error('Not signed in');
    return ['users', a.currentUser.uid];
  };
  const col = (name) => fs.collection(db, ...base(), name);

  async function readCollection(name) {
    const snap = await fs.getDocs(col(name));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const toMap = (rows) => Object.fromEntries(rows.map(({ id, ...rest }) => [id, rest]));

  async function writeAll(entries) { // entries: [[name, id, data]]
    for (let i = 0; i < entries.length; i += CHUNK) {
      const batch = fs.writeBatch(db);
      for (const [name, id, data] of entries.slice(i, i + CHUNK)) batch.set(fs.doc(db, ...base(), name, id), data);
      await batch.commit();
    }
  }

  return {
    user: () => a.currentUser,
    onUser: (cb) => auth.onAuthStateChanged(a, cb),
    async signIn() {
      const provider = new auth.GoogleAuthProvider();
      try {
        await auth.signInWithPopup(a, provider);
      } catch (e) {
        // Installed iOS PWAs often cannot open popups: fall back to a full-page redirect.
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
          await auth.signInWithRedirect(a, provider);
        } else throw e;
      }
    },
    signOut: () => auth.signOut(a),
    async pull() {
      const [vocab, stats, attempts, settings] = await Promise.all([
        readCollection('vocab'), readCollection('stats'), readCollection('attempts'),
        fs.getDoc(fs.doc(db, ...base(), 'meta', 'settings')),
      ]);
      return {
        vocab: toMap(vocab),
        stats: toMap(stats),
        attempts: attempts.map(({ id, ...rest }) => ({ id, ...rest })),
        settings: settings.exists() ? settings.data() : null,
      };
    },
    async push({ vocab, stats, attempts, settings }) {
      await writeAll([
        ...Object.entries(vocab).map(([id, d]) => ['vocab', id, d]),
        ...Object.entries(stats).map(([id, d]) => ['stats', id, d]),
        ...attempts.map((x) => ['attempts', x.id, x]),
        ...(settings ? [['meta', 'settings', settings]] : []),
      ]);
    },
    async wipe() {
      for (const name of ['vocab', 'stats', 'attempts', 'meta']) {
        const snap = await fs.getDocs(col(name));
        for (let i = 0; i < snap.docs.length; i += CHUNK) {
          const batch = fs.writeBatch(db);
          snap.docs.slice(i, i + CHUNK).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }
    },
  };
}
