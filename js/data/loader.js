import { validateQuestion } from '../logic/validate.js';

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
  for (const file of manifest.files ?? []) {
    let list;
    try {
      list = await getJson(fetchFn, base + file);
      if (!Array.isArray(list)) throw new Error('not an array');
    } catch (e) {
      warnings.push(`Skipped ${file}: ${e.message}`);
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
