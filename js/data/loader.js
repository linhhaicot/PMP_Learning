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
