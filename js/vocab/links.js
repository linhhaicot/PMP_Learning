// Links between vocabulary words, question domains/tags and recurring question patterns.
// Pure: used by scripts/build-vocab-links.mjs, the loader's validation and the UI.
const MAX_IDS = 5;
const MAX_TAGS = 3;
const MAX_DOMAINS = 2;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "change control board (CCB)" -> ["change control board", "CCB"]; "issue register / issue log" -> both parts.
export function termVariants(term) {
  const out = new Set();
  for (const part of String(term).split(/\s+\/\s+/)) {
    const bare = part.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (bare) out.add(bare);
    for (const m of part.matchAll(/\(([^)]+)\)/g)) if (m[1].trim().length >= 2) out.add(m[1].trim());
  }
  return [...out];
}

export function termRegex(term) {
  const parts = termVariants(term).map(escapeRe);
  if (!parts.length) return null;
  return new RegExp(`(?<![A-Za-z0-9])(?:${parts.join('|')})(?![A-Za-z0-9])`, 'i');
}

const body = (q) => [q.question, ...q.options.map((o) => o.text), q.pmi_reasoning ?? ''].join(' \n ');
const top = (counts, n) => Object.entries(counts)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([k]) => k);

export function buildLinks(words, questions, patterns) {
  const prepared = questions.map((q) => ({ q, text: body(q) }));
  const linkWords = {};
  for (const w of words) {
    const re = termRegex(w.term);
    if (!re) continue;
    const hits = prepared.filter((p) => re.test(p.text)).map((p) => p.q);
    if (!hits.length) continue;
    const domains = {};
    const tags = {};
    for (const q of hits) {
      domains[q.domain] = (domains[q.domain] ?? 0) + 1;
      for (const t of new Set(q.tags ?? [])) tags[t] = (tags[t] ?? 0) + 1;
    }
    // Questions that use the term in the stem teach it best; then the shortest ones.
    const inStem = (q) => (re.test(q.question) ? 0 : 1);
    const ids = hits.slice().sort((a, b) => inStem(a) - inStem(b) || a.question.length - b.question.length || a.id.localeCompare(b.id))
      .slice(0, MAX_IDS).map((q) => q.id);
    linkWords[w.id] = { domains: top(domains, MAX_DOMAINS), tags: top(tags, MAX_TAGS), questionIds: ids };
  }
  const linkPatterns = patterns.map((p) => ({
    id: p.id, pattern: p.pattern, vi: p.vi, tip: p.tip,
    questionIds: questions.filter((q) => p.re.test(q.question)).map((q) => q.id)
      .sort((a, b) => a.localeCompare(b)).slice(0, MAX_IDS),
  }));
  return { words: linkWords, patterns: linkPatterns };
}

export function validateLinks(links, wordIds, questionIds) {
  if (!links || typeof links !== 'object' || typeof links.words !== 'object' || !Array.isArray(links.patterns)) {
    return ['links must have words (object) and patterns (array)'];
  }
  const errs = [];
  const qs = new Set(questionIds);
  const ws = new Set(wordIds);
  for (const [id, l] of Object.entries(links.words)) {
    if (!ws.has(id)) errs.push(`links: unknown word ${id}`);
    if (!l || !Array.isArray(l.domains) || !Array.isArray(l.tags) || !Array.isArray(l.questionIds)) { errs.push(`links: bad entry for ${id}`); continue; }
    for (const q of l.questionIds) if (!qs.has(q)) errs.push(`links: ${id} references unknown question ${q}`);
  }
  const seen = new Set();
  for (const p of links.patterns) {
    if (!p || typeof p.id !== 'string' || typeof p.pattern !== 'string' || typeof p.tip !== 'string' || !Array.isArray(p.questionIds)) { errs.push('links: bad pattern entry'); continue; }
    if (seen.has(p.id)) errs.push(`links: duplicate pattern ${p.id}`);
    seen.add(p.id);
    for (const q of p.questionIds) if (!qs.has(q)) errs.push(`links: pattern ${p.id} references unknown question ${q}`);
  }
  return errs;
}

export const wordLinks = (links, wordId) => links?.words?.[wordId] ?? null;

export function filterWordsByDomain(words, links, domain) {
  if (!domain) return words;
  return words.filter((w) => wordLinks(links, w.id)?.domains.includes(domain));
}

// Questions linked to words the learner still finds hard (level 0-1), most-linked first.
export function weakQuestionIds(words, links, progress, limit = 30) {
  const score = new Map();
  for (const w of words) {
    if ((progress[w.id]?.level ?? 0) >= 2) continue;
    for (const id of wordLinks(links, w.id)?.questionIds ?? []) score.set(id, (score.get(id) ?? 0) + 1);
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([id]) => id);
}
