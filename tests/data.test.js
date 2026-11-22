import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFromDisk } from '../scripts/validate-data.mjs';
import { validateBank } from '../js/logic/validate.js';

test('question bank in data/ is valid and matches manifest.json', () => {
  const { manifest, files } = loadFromDisk();
  assert.deepEqual(validateBank(files, manifest), []);
});
