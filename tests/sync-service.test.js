import test from 'node:test';
import assert from 'node:assert/strict';
import { createSync } from '../js/sync/index.js';
import { createMemoryStorage } from '../js/storage/memory.js';

const settings = { get: () => null, set: () => {} };

function fakeAdapter() {
  let user = null;
  let cb = () => {};
  const data = { vocab: {}, stats: {}, attempts: [], settings: null };
  return {
    data,
    user: () => user,
    onUser: (fn) => { cb = fn; },
    signIn: async () => { user = { email: 'me@example.com' }; cb(user); },
    signOut: async () => { user = null; cb(null); },
    pull: async () => structuredClone(data),
    push: async (x) => { Object.assign(data.vocab, x.vocab); },
    wipe: async () => { data.vocab = {}; },
  };
}
const tick = () => new Promise((r) => setImmediate(r));

test('without a config sync is off and every call is a harmless no-op', async () => {
  const sync = createSync({ storage: createMemoryStorage(), config: null });
  assert.equal(sync.status.state, 'off');
  sync.schedule();
  await sync.syncNow();
  await sync.signIn();
  await sync.wipeRemote();
  assert.equal(sync.status.state, 'off');
});

test('sign in connects, syncs local progress up and reports idle', async () => {
  const storage = createMemoryStorage();
  await storage.putVocabProgress({ w: { level: 2, correct: 1, wrong: 0, lastSeen: 5 } });
  const adapter = fakeAdapter();
  const sync = createSync({ storage, config: {}, loadAdapter: async () => adapter, settings });
  await sync.signIn();
  await tick(); await tick();
  assert.equal(sync.status.state, 'idle');
  assert.equal(sync.status.user, 'me@example.com');
  assert.equal(adapter.data.vocab.w.level, 2);
});

test('an adapter that fails to load gives an error state, not an exception', async () => {
  const sync = createSync({ storage: createMemoryStorage(), config: {}, loadAdapter: async () => { throw new Error('offline'); }, settings });
  await sync.signIn();
  assert.equal(sync.status.state, 'error');
  assert.match(sync.status.error, /Sync unavailable/);
});

test('a failing pull sets error and keeps local data', async () => {
  const storage = createMemoryStorage();
  await storage.putVocabProgress({ w: { level: 1, correct: 0, wrong: 0, lastSeen: 1 } });
  const adapter = fakeAdapter();
  adapter.pull = async () => { throw new Error('network'); };
  const sync = createSync({ storage, config: {}, loadAdapter: async () => adapter, settings });
  await sync.signIn();
  await tick(); await tick();
  assert.equal(sync.status.state, 'error');
  assert.equal((await storage.getVocabProgress()).w.level, 1);
});

test('wipeRemote clears the cloud copy only when signed in', async () => {
  const adapter = fakeAdapter();
  adapter.data.vocab.x = { level: 1 };
  const sync = createSync({ storage: createMemoryStorage(), config: {}, loadAdapter: async () => adapter, settings });
  await sync.wipeRemote();
  assert.ok(adapter.data.vocab.x);
  await sync.signIn();
  await tick(); await tick();
  await sync.wipeRemote();
  assert.deepEqual(adapter.data.vocab, {});
});
