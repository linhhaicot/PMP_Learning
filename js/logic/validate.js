import { DOMAINS } from '../config.js';

export function validateQuestion(q) {
  if (!q || typeof q !== 'object') return ['question is not an object'];
  const errs = [];
  const at = (m) => `${q.id ?? '(no id)'}: ${m}`;
  if (typeof q.id !== 'string' || !q.id) errs.push(at('missing id'));
  if (!DOMAINS.includes(q.domain)) errs.push(at(`invalid domain "${q.domain}"`));
  if (!Array.isArray(q.tags) || q.tags.some((t) => typeof t !== 'string')) errs.push(at('tags must be an array of strings'));
  for (const f of ['question', 'question_vi', 'pmi_reasoning']) {
    if (typeof q[f] !== 'string' || !q[f].trim()) errs.push(at(`missing ${f}`));
  }
  if (!Array.isArray(q.options) || q.options.length < 2) {
    errs.push(at('needs at least 2 options'));
    return errs;
  }
  const keys = new Set();
  for (const o of q.options) {
    if (!o || typeof o.key !== 'string' || !o.key) { errs.push(at('option without key')); continue; }
    if (keys.has(o.key)) errs.push(at(`duplicate option key ${o.key}`));
    keys.add(o.key);
    for (const f of ['text', 'text_vi', 'why']) {
      if (typeof o[f] !== 'string' || !o[f].trim()) errs.push(at(`option ${o.key} missing ${f}`));
    }
  }
  if (typeof q.answer !== 'string' || !keys.has(q.answer)) errs.push(at(`answer "${q.answer}" is not one of the options`));
  return errs;
}

export function validateBank(filesByName, manifest) {
  const errs = [];
  const seen = new Set();
  const counts = {};
  for (const [name, list] of Object.entries(filesByName)) {
    if (!Array.isArray(list)) { errs.push(`${name}: file must contain an array`); continue; }
    for (const q of list) {
      errs.push(...validateQuestion(q).map((e) => `${name}: ${e}`));
      if (q && q.id) {
        if (seen.has(q.id)) errs.push(`${name}: duplicate id ${q.id}`);
        seen.add(q.id);
      }
      if (q && q.domain) counts[q.domain] = (counts[q.domain] || 0) + 1;
    }
  }
  for (const d of DOMAINS) {
    const declared = manifest.counts?.[d] ?? 0;
    if (declared !== (counts[d] ?? 0)) errs.push(`manifest count for ${d} is ${declared} but found ${counts[d] ?? 0}`);
  }
  return errs;
}
