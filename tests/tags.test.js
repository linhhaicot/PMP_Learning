import test from 'node:test';
import assert from 'node:assert/strict';
import { TAG_ALIASES, normalizeTags, countTags, visibleTags } from '../js/logic/tags.js';

test('countTags counts each tag once per question', () => {
  const qs = [{ tags: ['a', 'b', 'a'] }, { tags: ['a'] }, { tags: [] }, {}];
  assert.deepEqual(countTags(qs), { a: 2, b: 1 });
});

test('normalizeTags maps aliases to their canonical tag and removes duplicates', () => {
  assert.deepEqual(normalizeTags(['virtual-teams', 'people']), ['virtual-team', 'people']);
  assert.deepEqual(normalizeTags(['change', 'org-change', 'organizational-change']), ['change-management']);
  assert.deepEqual(normalizeTags(['issues', 'issue']), ['issue']);
  assert.deepEqual(normalizeTags(['agile']), ['agile']);
});

test('alias table never maps a tag to itself or to another alias', () => {
  for (const [from, to] of Object.entries(TAG_ALIASES)) {
    assert.notEqual(from, to);
    assert.equal(TAG_ALIASES[to], undefined, `${from} -> ${to} is chained`);
  }
});

const counts = { people: 9, process: 9, agile: 5, risk: 3, scope: 2, solo: 1, zeta: 2 };

test('collapsed view shows the topN tags by count, ties alphabetical', () => {
  const v = visibleTags(counts, { topN: 3 });
  assert.deepEqual(v.tags, ['people', 'process', 'agile']);
});

test('collapsed view reports how many more tags the expanded view would add', () => {
  const v = visibleTags(counts, { topN: 3, minCount: 2 });
  // expanded (>= 2 questions): people, process, agile, risk, scope, zeta = 6, collapsed shows 3
  assert.equal(v.canToggle, true);
  assert.equal(v.moreCount, 3);
});

test('expanded view hides tags below minCount and keeps the count order', () => {
  const v = visibleTags(counts, { expanded: true, minCount: 2 });
  assert.deepEqual(v.tags, ['people', 'process', 'agile', 'risk', 'scope', 'zeta']);
  assert.equal(v.moreCount, 0);
});

test('a selected tag stays visible even when it is outside the top tags or below minCount', () => {
  const collapsed = visibleTags(counts, { topN: 2, selected: new Set(['risk', 'solo']) });
  assert.deepEqual(collapsed.tags, ['people', 'process', 'risk', 'solo']);
  const expanded = visibleTags(counts, { expanded: true, minCount: 2, selected: new Set(['solo']) });
  assert.ok(expanded.tags.includes('solo'));
});

test('selected tags that do not exist in the data are ignored', () => {
  const v = visibleTags(counts, { topN: 2, selected: new Set(['ghost']) });
  assert.deepEqual(v.tags, ['people', 'process']);
});

test('canToggle is false when expanding would not reveal anything', () => {
  const v = visibleTags({ a: 3, b: 2 }, { topN: 10 });
  assert.equal(v.canToggle, false);
  assert.equal(v.moreCount, 0);
});

test('empty counts give an empty list', () => {
  assert.deepEqual(visibleTags({}, {}).tags, []);
});
