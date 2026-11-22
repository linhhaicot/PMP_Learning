import { MASTERY_STREAK } from '../config.js';

export const emptyStat = () => ({ correct: 0, wrong: 0, streak: 0, lastSeen: 0 });

export function applyAnswer(stat, isCorrect, now) {
  const s = stat ?? emptyStat();
  return {
    correct: s.correct + (isCorrect ? 1 : 0),
    wrong: s.wrong + (isCorrect ? 0 : 1),
    streak: isCorrect ? s.streak + 1 : 0,
    lastSeen: now,
  };
}

export const isSeen = (stat) => !!stat && stat.correct + stat.wrong > 0;
export const needsReview = (stat) => !!stat && stat.wrong > 0 && stat.streak < MASTERY_STREAK;
export const isMastered = (stat) => !!stat && stat.wrong > 0 && stat.streak >= MASTERY_STREAK;
