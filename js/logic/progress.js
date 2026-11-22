import { gradeSession } from './session.js';
import { scoreAttempt } from './scoring.js';
import { applyAnswer } from './mastery.js';

export async function finalizeAttempt(storage, session, questionsById, now) {
  const items = gradeSession(session, questionsById);
  const score = scoreAttempt(items);
  const attempt = {
    id: session.id,
    type: session.type,
    mode: session.mode,
    filter: session.filter,
    startedAt: session.startedAt,
    finishedAt: now,
    durationSec: Math.round((now - session.startedAt) / 1000),
    total: score.total,
    correct: score.correct,
    percent: score.percent,
    byDomain: score.byDomain,
  };
  const rows = items.map((i) => ({ attemptId: session.id, answeredAt: now, ...i }));

  const stats = await storage.getStats();
  const updates = {};
  for (const row of rows) {
    if (row.chosen === null) continue;
    updates[row.questionId] = applyAnswer(updates[row.questionId] ?? stats[row.questionId], row.correct, now);
  }

  await storage.saveAttempt(attempt);
  await storage.saveAnswers(rows);
  await storage.putStats(updates);
  await storage.clearActiveSession();
  return { attempt, score, items };
}
