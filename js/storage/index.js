import { createIdbStorage } from './idb.js';
import { createMemoryStorage } from './memory.js';

export async function createStorage() {
  try {
    if (!('indexedDB' in globalThis)) throw new Error('IndexedDB unavailable');
    return { storage: await createIdbStorage(), persistent: true };
  } catch {
    return { storage: createMemoryStorage(), persistent: false };
  }
}
