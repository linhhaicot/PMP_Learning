export const EXPORT_APP = 'pmp-practice';
export const EXPORT_VERSION = 2;
const SUPPORTED_VERSIONS = [1, 2];

export async function buildExport(storage, now) {
  const data = await storage.exportAll();
  return { app: EXPORT_APP, version: EXPORT_VERSION, exportedAt: now, ...data };
}

export function parseImport(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
  if (!obj || obj.app !== EXPORT_APP) return { ok: false, error: 'This file was not exported by this app.' };
  if (!SUPPORTED_VERSIONS.includes(obj.version)) return { ok: false, error: `Unsupported export version ${obj.version}.` };
  const statsOk = obj.stats && typeof obj.stats === 'object' && !Array.isArray(obj.stats);
  if (!Array.isArray(obj.attempts) || !Array.isArray(obj.answers) || !statsOk) {
    return { ok: false, error: 'Export file is missing progress data.' };
  }
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const nums = (o, keys) => keys.every((k) => Number.isFinite(o[k]));
  for (const a of obj.attempts) {
    if (!isObj(a) || typeof a.id !== 'string' || !a.id
      || !nums(a, ['startedAt', 'finishedAt', 'total', 'correct', 'percent'])) {
      return { ok: false, error: 'Export file has a malformed attempt.' };
    }
  }
  for (const r of obj.answers) {
    if (!isObj(r) || typeof r.attemptId !== 'string' || typeof r.questionId !== 'string'
      || typeof r.correct !== 'boolean' || !(typeof r.chosen === 'string' || r.chosen === null)) {
      return { ok: false, error: 'Export file has a malformed answer.' };
    }
  }
  for (const s of Object.values(obj.stats)) {
    if (!isObj(s) || !nums(s, ['correct', 'wrong', 'streak', 'lastSeen'])) {
      return { ok: false, error: 'Export file has malformed statistics.' };
    }
  }
  // Version 1 files have no vocabulary progress; version 2 files must carry a valid vocab object.
  let vocab = {};
  if (obj.version >= 2) {
    if (!isObj(obj.vocab)) return { ok: false, error: 'Export file is missing vocabulary progress.' };
    for (const p of Object.values(obj.vocab)) {
      if (!isObj(p) || !Number.isInteger(p.level) || p.level < 0 || p.level > 3
        || !nums(p, ['correct', 'wrong', 'lastSeen'])) {
        return { ok: false, error: 'Export file has malformed vocabulary progress.' };
      }
    }
    vocab = obj.vocab;
  }
  return { ok: true, data: { attempts: obj.attempts, answers: obj.answers, stats: obj.stats, vocab } };
}
