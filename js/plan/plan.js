import { dayKey } from '../logic/stats.js';

export const DEFAULT_EXAM_DATE = '2026-12-23';
export const MAX_DAILY_QUESTIONS = 60;
export const MAX_DAILY_WORDS = 25;
const KEYWORDS = { min: 5, max: 15 };
const MOCK_DAYS_LEFT = [10, 3];
const FINAL_CAP = { questions: 30, vocab: 20 };

const parseDay = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};

export function daysUntil(examDate, now) {
  return Math.round((parseDay(examDate) - parseDay(dayKey(now))) / 86400000);
}

export function phaseFor(daysLeft) {
  if (daysLeft < 0) return 'past';
  if (daysLeft === 0) return 'exam';
  if (daysLeft <= 3) return 'final';
  if (daysLeft <= 10) return 'consolidate';
  return 'foundation';
}

// Daily targets recomputed from what is still left, so a skipped day raises the next day's goal.
export function planForToday({ today, examDate, vocab, questions, vocabProgress, stats, focusTotal = 0 }) {
  const daysLeft = daysUntil(examDate, today);
  const phase = phaseFor(daysLeft);
  const empty = { daysLeft, phase, targets: { vocab: 0, questions: 0, mock: false, keywords: 0 }, warnings: [] };
  if (phase === 'past' || phase === 'exam') return empty;

  const unmasteredWords = vocab.filter((w) => (vocabProgress[w.id]?.level ?? 0) < 3).length;
  const weakWords = vocab.filter((w) => (vocabProgress[w.id]?.level ?? 0) < 2).length;
  const unmasteredQs = questions.filter((q) => !((stats[q.id]?.streak ?? 0) >= 2 && (stats[q.id].correct + stats[q.id].wrong) > 0)).length;

  const vocabDays = Math.max(1, daysLeft - 3); // days before the final phase
  const questionDays = Math.max(1, daysLeft - 1);
  let vocabTarget = Math.ceil(unmasteredWords / vocabDays);
  let questionTarget = Math.ceil(unmasteredQs / questionDays);
  const warnings = [];
  if (phase === 'final') {
    vocabTarget = Math.min(weakWords, FINAL_CAP.vocab);
    questionTarget = Math.min(questionTarget, FINAL_CAP.questions);
  } else {
    if (questionTarget > MAX_DAILY_QUESTIONS) warnings.push(`Daily goal is ${questionTarget} questions: more than ${MAX_DAILY_QUESTIONS}. Consider moving the exam date or studying more now.`);
    if (vocabTarget > MAX_DAILY_WORDS) warnings.push(`Daily goal is ${vocabTarget} words: more than ${MAX_DAILY_WORDS}.`);
  }
  // Key words from mistakes: spread over the days left, between 5 and 15 a day, never more than exist.
  const keywords = Math.min(focusTotal, Math.min(KEYWORDS.max, Math.max(KEYWORDS.min, Math.ceil(focusTotal / Math.max(1, daysLeft - 1)))));
  return { daysLeft, phase, targets: { vocab: vocabTarget, questions: questionTarget, mock: MOCK_DAYS_LEFT.includes(daysLeft), keywords }, warnings };
}

export function doneToday({ attempts, vocabProgress, now, focusIds = [] }) {
  const key = dayKey(now);
  const questions = attempts.filter((a) => dayKey(a.finishedAt) === key).reduce((n, a) => n + a.total, 0);
  const vocab = Object.values(vocabProgress).filter((p) => p.lastSeen && dayKey(p.lastSeen) === key).length;
  const keywords = focusIds.filter((id) => vocabProgress[id]?.lastSeen && dayKey(vocabProgress[id].lastSeen) === key).length;
  return { questions, vocab, keywords };
}
