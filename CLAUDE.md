# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose
Personal PWA for offline daily PMP practice. Spec: `docs/superpowers/specs/2026-11-22-pmp-practice-pwa-design.md`; plan: `docs/superpowers/plans/2026-11-22-pmp-practice-pwa.md`.

## Commands
- `npm test` – all tests (`node --test tests/*.test.js`); single file: `node --test tests/selector.test.js`
- `npm run validate` – validate the question bank in `data/`
- `npm run serve` – local server on :8080 (service worker needs localhost/HTTPS)
- `npm run build:sw` – **must be re-run after changing any shell file** (`js/`, `css/`, `icons/`, `index.html`, `manifest.webmanifest`); it regenerates `sw-manifest.js`, whose hash makes browsers pick up the new service worker. `tests/precache.test.js` fails when stale.

## Architecture
- No build step, no dependencies. ES modules loaded directly by the browser; all URLs relative (GitHub Pages serves under `/<repo>/`).
- `js/logic/*` is pure (no DOM) and fully unit-tested; `js/ui/*` are thin screens (verified manually via `docs/manual-checklist.md`). Keep new logic in `js/logic/` with tests.
- Storage is an async interface (`js/storage/`): IndexedDB in the browser, in-memory for tests and as a fallback. `finalizeAttempt` (`js/logic/progress.js`) is the single place that persists a finished session.
- Sessions are serializable objects saved after every action, so a half-done session can be resumed.
- Service worker: shell is cache-first (list/version from `sw-manifest.js`); `data/` (the app's question-bank folder only; `js/data/loader.js` stays cache-first) is network-first with cache fallback, so data-only updates need no service worker change.

## Rules that are easy to break
- App UI and question text are English only; Vietnamese (translation, `why`, `pmi_reasoning`) is shown only after answering (practice) or submitting (mock exam).
- Question `id`s must stay stable (history and "wrong answers" reference them). v1 supports one correct answer (`answer` is a string).
- Render content via text nodes only, never `innerHTML`.
