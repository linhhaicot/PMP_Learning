// Tags that mean the same thing are merged into one canonical tag (used by scripts/normalize-tags.mjs).
export const TAG_ALIASES = {
  'virtual-teams': 'virtual-team',
  issues: 'issue',
  closure: 'closing',
  adaptive: 'adaptive-planning',
  change: 'change-management',
  'org-change': 'change-management',
  'organizational-change': 'change-management',
};

export function normalizeTags(tags) {
  const out = [];
  for (const t of tags) {
    const canonical = TAG_ALIASES[t] ?? t;
    if (!out.includes(canonical)) out.push(canonical);
  }
  return out;
}

export function countTags(questions) {
  const counts = {};
  for (const q of questions) {
    for (const t of new Set(q.tags ?? [])) counts[t] = (counts[t] ?? 0) + 1;
  }
  return counts;
}

// Which tag chips the Home screen shows.
// Collapsed: the `topN` tags with the most questions. Expanded: every tag with >= `minCount` questions.
// A selected tag is always shown. Ties are ordered alphabetically.
export function visibleTags(counts, { expanded = false, selected = new Set(), topN = 10, minCount = 2 } = {}) {
  const sorted = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  const withSelected = (base) => {
    const keep = new Set(base);
    for (const t of selected) if (counts[t] !== undefined) keep.add(t);
    return sorted.filter((t) => keep.has(t));
  };
  const collapsed = withSelected(sorted.slice(0, topN));
  const full = withSelected(sorted.filter((t) => counts[t] >= minCount));
  const tags = expanded ? full : collapsed;
  const moreCount = expanded ? 0 : Math.max(0, full.length - collapsed.length);
  return { tags, canToggle: full.length > collapsed.length, moreCount };
}
