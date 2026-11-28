export const normalizeText = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

const isText = (v) => typeof v === 'string' && v.trim() !== '';

export function validateWord(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return ['word is not an object'];
  const errs = [];
  const at = (m) => `${w.id ?? '(no id)'}: ${m}`;
  if (!isText(w.id)) errs.push(at('missing id'));
  if (!isText(w.term)) errs.push(at('missing term'));
  if (!isText(w.meaning)) errs.push(at('missing meaning'));
  return errs;
}

export function validateVocab(words) {
  if (!Array.isArray(words)) return ['vocab words must be an array'];
  const errs = [];
  const ids = new Set();
  const terms = new Set();
  for (const w of words) {
    errs.push(...validateWord(w));
    if (!w || typeof w !== 'object') continue;
    if (isText(w.id)) {
      if (ids.has(w.id)) errs.push(`duplicate id ${w.id}`);
      ids.add(w.id);
    }
    if (isText(w.term)) {
      const key = normalizeText(w.term);
      if (terms.has(key)) errs.push(`duplicate term "${w.term}"`);
      terms.add(key);
    }
  }
  return errs;
}
