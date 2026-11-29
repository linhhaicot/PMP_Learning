# Sync, Vocab Links, Progress and Exam Plan — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Progress % and an exam countdown plan, vocabulary linked to domains/tags/question patterns, and Firebase sync across devices (spec: `docs/superpowers/specs/2026-11-29-sync-links-plan-design.md`).

**Architecture:** Pure logic with tests in `js/logic`, `js/plan`, `js/vocab`, `js/sync`; thin UI; Firebase behind an adapter loaded lazily. Sync is stateless: pull all remote docs, merge per item (newer `lastSeen`/`finishedAt` wins), push only items where local wins.

**Tech Stack:** Vanilla ES modules, `node --test`, Firebase JS SDK 10.14.1 from gstatic (lazy `import()`), no build step.

## Global Constraints
- UI text English only; Vietnamese only after answering. Text nodes only, never `innerHTML`.
- `data/vocab.json` stays `id`, `term`, `meaning`. Ids stay stable.
- New features must never break flashcards, Learn or practice: every loader and sync failure degrades to a warning/toast.
- After editing any shell file run `npm run build:sw`; `npm test` must pass before each commit.
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Deviation from the spec: sync needs no "dirty set" (the merge compares records), so nothing new is stored for it; the exam date lives in `localStorage` key `examDate` with `examDateAt`.

## Tasks

### Task 1: Progress summary (`js/logic/progress-summary.js`)
- `vocabSummary(words, progress)` → `{total, counts[4], masteredPct, masteryPct}`; `questionSummary(questions, stats)` → `{total, seen, mastered, seenPct, masteredPct, byDomain}`; mastered = streak >= MASTERY_STREAK.
- Test: `tests/progress-summary.test.js`. Commit.

### Task 2: Exam plan (`js/plan/plan.js`)
- `daysUntil(examDate, now)`, `planForToday({today, examDate, vocab, questions, vocabProgress, stats})` → `{daysLeft, phase, targets:{vocab, questions, mock}, warnings}`; `doneToday({attempts, vocabProgress, now})`.
- Phases by daysLeft: >=11 foundation, 4–10 consolidate, 1–3 final, 0 exam, <0 past. Mock on daysLeft 10 and 3.
- Test: `tests/plan.test.js` (29/11 → 24 days, 13/12 and 20/12 mocks). Commit.

### Task 3: Progress + Today UI
- `js/ui/bars.js` (`barRow`, moved out of stats.js); progress on Vocab, Home, Stats; `js/ui/today.js` card; exam date field in Settings; Home wiring. `npm run build:sw`, tests, commit.

### Task 4: Links logic (`js/vocab/links.js`, `js/vocab/patterns.js`)
- `buildLinks(words, questions, patterns)`, `validateLinks`, `wordLinks`, `filterWordsByLink`, `weakQuestionIds`. Test `tests/vocab-links.test.js`. Commit.

### Task 5: Links data + loader
- `scripts/build-vocab-links.mjs` → `data/vocab-links.json`; manifest `vocabLinks`; `loadVocabLinks` in loader (never throws); validate-data, precache and dist include the file. Tests. Commit.

### Task 6: Links UI
- "Used in" line on flashcard back and Learn feedback; domain filter and patterns list on Vocab; "Practice questions with my weak words" (launch accepts `questionIds`). Commit.

### Task 7: Sync merge + engine (`js/sync/merge.js`, `js/sync/engine.js`)
- `mergeMaps`, `mergeAttempts`, `mergeSettings`; `runSync({storage, remote, settings})`; `createScheduler`; storage proxy `withSyncHooks`. Tests with a fake remote. Commit.

### Task 8: Firebase adapter + UI
- `js/sync/firebase-config.js` (null = off), `js/sync/firebase.js` (lazy SDK, sign in/out, pull, push, wipe), `firestore.rules`, Settings sync card, boot wiring, delete-all warns about the cloud copy. Docs (README, CLAUDE.md, manual checklist). Commit.

### Task 9: Ship
- Full `npm test`, `npm run validate`, `npm run build`, merge to `main`, push, watch CI/CD, verify live site.
