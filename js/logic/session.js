export function createSession({ id, type, mode, questionIds, startedAt, minutes = null, filter = {} }) {
  return {
    id, type, mode, filter,
    questionIds: questionIds.slice(),
    index: 0,
    answers: {},
    marked: {},
    startedAt,
    deadline: minutes ? startedAt + minutes * 60000 : null,
    status: 'active',
    submittedAt: null,
  };
}

export const isLocked = (s, qid) => s.mode === 'practice' && s.answers[qid] !== undefined;

export function answer(s, qid, chosen) {
  if (s.status !== 'active' || isLocked(s, qid)) return s;
  return { ...s, answers: { ...s.answers, [qid]: chosen } };
}

export function goTo(s, index) {
  return { ...s, index: Math.max(0, Math.min(index, s.questionIds.length - 1)) };
}
export const next = (s) => goTo(s, s.index + 1);
export const prev = (s) => goTo(s, s.index - 1);

export function toggleMark(s, qid) {
  const marked = { ...s.marked };
  if (marked[qid]) delete marked[qid];
  else marked[qid] = true;
  return { ...s, marked };
}

export function submit(s, now) {
  return s.status === 'submitted' ? s : { ...s, status: 'submitted', submittedAt: now };
}

export const remainingMs = (s, now) => (s.deadline === null ? null : Math.max(0, s.deadline - now));
export const isExpired = (s, now) => s.deadline !== null && now >= s.deadline;

export function progress(s) {
  return { answered: Object.keys(s.answers).length, total: s.questionIds.length };
}

export function gradeSession(s, questionsById) {
  return s.questionIds
    .filter((id) => questionsById[id])
    .map((id) => {
      const q = questionsById[id];
      const chosen = s.answers[id] ?? null;
      return { questionId: id, domain: q.domain, chosen, correct: chosen === q.answer };
    });
}
