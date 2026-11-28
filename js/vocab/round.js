// State machine for one Learn round. A word leaves the queue only after a correct answer;
// a wrong answer sends it to the end. All transitions return new objects.
export function createRound(wordIds) {
  return { queue: wordIds.slice(), attempted: {}, firstTryCorrect: {}, total: wordIds.length };
}

export const currentId = (state) => state.queue[0] ?? null;
export const isRoundDone = (state) => state.queue.length === 0;

export function answerRound(state, correct) {
  const id = currentId(state);
  if (id === null) return { state, event: null };
  const firstAttempt = state.attempted[id] !== true;
  const rest = state.queue.slice(1);
  const next = {
    queue: correct ? rest : [...rest, id],
    attempted: { ...state.attempted, [id]: true },
    firstTryCorrect: firstAttempt ? { ...state.firstTryCorrect, [id]: correct } : state.firstTryCorrect,
    total: state.total,
  };
  return { state: next, event: { id, correct, firstAttempt } };
}

export function roundSummary(state) {
  const firstTryCorrect = Object.values(state.firstTryCorrect).filter(Boolean).length;
  return { total: state.total, firstTryCorrect, retried: state.total - firstTryCorrect };
}
