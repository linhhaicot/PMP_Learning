# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose
Personal PWA for offline daily PMP practice. Specs: `docs/superpowers/specs/2026-11-22-pmp-practice-pwa-design.md` (practice app) and `2026-11-28-vocab-tags-cicd-design.md` (vocabulary study, tag list, CI/CD); plan: `docs/superpowers/plans/2026-11-22-pmp-practice-pwa.md`.

## Commands
- `npm test` – all tests (`node --test tests/*.test.js`); single file: `node --test tests/selector.test.js`
- `npm run validate` – validate the question bank and `data/vocab.json`
- `npm run build` – assemble `dist/` (only runtime files); this is what CI publishes
- `node scripts/import-vocab.mjs <quizlet-export.txt> [--dry]` – import vocabulary, keeping only term and meaning and the ids of known terms
- `node scripts/build-vocab-links.mjs` – regenerate `data/vocab-links.json` (word → domains/tags/example questions, question patterns)
- `npm run serve` – local server on :8080 (service worker needs localhost/HTTPS)
- `npm run build:sw` – **must be re-run after changing any shell file** (`js/`, `css/`, `icons/`, `index.html`, `manifest.webmanifest`); it regenerates `sw-manifest.js`, whose hash makes browsers pick up the new service worker. `tests/precache.test.js` fails when stale.

## Architecture
- No build step, no dependencies. ES modules loaded directly by the browser; all URLs relative (GitHub Pages serves under `/<repo>/`).
- `js/logic/*` is pure (no DOM) and fully unit-tested; `js/ui/*` are thin screens (verified manually via `docs/manual-checklist.md`). Keep new logic in `js/logic/` with tests.
- Storage is an async interface (`js/storage/`): IndexedDB in the browser, in-memory for tests and as a fallback. `finalizeAttempt` (`js/logic/progress.js`) is the single place that persists a finished session.
- Sessions are serializable objects saved after every action, so a half-done session can be resumed.
- Vocabulary study lives in `js/vocab/` (pure: levels, deck/Learn-round building, round state machine, validation) and `js/ui/{vocab,flashcards,learn,speak}.js`. Progress per word is `{level 0-3, correct, wrong, lastSeen}` in the IndexedDB `vocab` store (DB v2); export files are version 2 (version 1 still imports). `loadVocab` never throws; vocabulary problems are warnings.
- Progress and plan: `js/logic/progress-summary.js` (% mastered/seen) and `js/plan/plan.js` (phase and daily goals from the exam date in `localStorage` `examDate`, default 2026-12-23). Both are pure.
- Key terms: `js/vocab/focus.js` (pure) finds vocabulary words inside a question (inflection-tolerant) and the "focus words" met in questions answered wrongly; `js/ui/keyTerms.js` shows them after answering and serves the `focus` pseudo domain (`#/vocab/flashcards|learn/0-1-2/focus`)); the exam plan adds a daily "Key words from mistakes" goal (`targets.keywords`, 5-15 a day).
- Vocabulary links: `data/vocab-links.json` is generated (`js/vocab/links.js`, `patterns.js`); `loadVocabLinks` never throws and the app works without it.
- Sync (`js/sync/`): `merge.js` + `engine.js` are pure and tested with a fake remote; `firebase.js` is the only file that touches Firebase and is loaded lazily from the CDN; `firebase-config.js` = null means sync is off. The engine must use the raw storage, the UI uses `withSyncHooks(storage)` which schedules a debounced sync after writes. Merge never deletes.
- CI/CD: `.github/workflows/ci-cd.yml` runs tests, data validation, the `sw-manifest.js` freshness check and `npm run build` on every push/PR, and deploys `dist/` to GitHub Pages only from `main` after tests pass. `tests/ci.test.js` keeps the workflow aligned with `package.json`.
- Service worker: shell is cache-first (list/version from `sw-manifest.js`); `data/` (the app's question-bank folder only; `js/data/loader.js` stays cache-first) is network-first with cache fallback, so data-only updates need no service worker change.

## Rules that are easy to break
- App UI and question text are English only; Vietnamese (translation, `why`, `pmi_reasoning`) is shown only after answering (practice) or submitting (mock exam).
- Question `id`s must stay stable (history and "wrong answers" reference them). v1 supports one correct answer (`answer` is a string).
- Render content via text nodes only, never `innerHTML`.
- Vocabulary data holds only `id`, `term` and `meaning` (no phonetics, part of speech or examples). Word `id`s must stay stable because progress references them.
