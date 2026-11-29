import { validateQuestion } from '../logic/validate.js';
import { validateWord, normalizeText } from '../vocab/validate.js';
import { validateLinks } from '../vocab/links.js';

async function getJson(fetchFn, url) {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function loadBank(fetchFn = (...a) => fetch(...a), base = 'data/') {
  let manifest;
  try {
    manifest = await getJson(fetchFn, base + 'manifest.json');
  } catch (e) {
    const err = new Error('MANIFEST_UNAVAILABLE');
    err.cause = e;
    throw err;
  }

  const questions = [];
  const warnings = [];
  const seen = new Set();
  const files = manifest.files ?? [];
  const results = await Promise.all(files.map(async (file) => {
    try {
      const list = await getJson(fetchFn, base + file);
      if (!Array.isArray(list)) throw new Error('not an array');
      return { list };
    } catch (e) {
      return { error: e };
    }
  }));
  for (const [i, file] of files.entries()) {
    const { list, error } = results[i];
    if (error) {
      warnings.push(`Skipped ${file}: ${error.message}`);
      continue;
    }
    for (const q of list) {
      const errs = validateQuestion(q);
      if (errs.length) { warnings.push(`Skipped a question in ${file}: ${errs[0]}`); continue; }
      if (seen.has(q.id)) { warnings.push(`Skipped duplicate id ${q.id} in ${file}`); continue; }
      seen.add(q.id);
      questions.push(q);
    }
  }
  return { questions, warnings, dataVersion: manifest.dataVersion };
}

// Vocabulary is optional and never blocks the app: problems become warnings and an empty list.
export async function loadVocab(fetchFn = (...a) => fetch(...a), base = 'data/') {
  let manifest;
  try {
    manifest = await getJson(fetchFn, base + 'manifest.json');
  } catch (e) {
    return { words: [], warnings: [`Vocabulary unavailable: ${e.message}`], dataVersion: null };
  }
  const file = manifest.vocab;
  if (!file) return { words: [], warnings: [], dataVersion: null };

  let doc;
  try {
    doc = await getJson(fetchFn, base + file);
    if (!doc || !Array.isArray(doc.words)) throw new Error('words is not an array');
  } catch (e) {
    return { words: [], warnings: [`Skipped ${file}: ${e.message}`], dataVersion: null };
  }

  const words = [];
  const warnings = [];
  const ids = new Set();
  const terms = new Set();
  for (const w of doc.words) {
    const errs = validateWord(w);
    if (errs.length) { warnings.push(`Skipped a word in ${file}: ${errs[0]}`); continue; }
    if (ids.has(w.id)) { warnings.push(`Skipped duplicate id ${w.id} in ${file}`); continue; }
    const key = normalizeText(w.term);
    if (terms.has(key)) { warnings.push(`Skipped duplicate term "${w.term}" in ${file}`); continue; }
    ids.add(w.id);
    terms.add(key);
    words.push({ id: w.id, term: w.term, meaning: w.meaning });
  }
  return { words, warnings, dataVersion: doc.dataVersion ?? null };
}

// Links between words, domains and question patterns are optional too: any problem means "no links".
export async function loadVocabLinks(words, questions, fetchFn = (...a) => fetch(...a), base = 'data/') {
  const none = (warning) => ({ links: { words: {}, patterns: [] }, warnings: warning ? [warning] : [] });
  let file;
  try {
    file = (await getJson(fetchFn, base + 'manifest.json')).vocabLinks;
  } catch (e) {
    return none(`Vocabulary links unavailable: ${e.message}`);
  }
  if (!file) return none();
  try {
    const doc = await getJson(fetchFn, base + file);
    const errs = validateLinks(doc, words.map((w) => w.id), questions.map((q) => q.id));
    if (errs.length) return none(`Skipped ${file}: ${errs[0]}`);
    return { links: { words: doc.words, patterns: doc.patterns }, warnings: [] };
  } catch (e) {
    return none(`Skipped ${file}: ${e.message}`);
  }
}
