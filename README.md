# PMP Practice PWA

Offline-installable app for daily PMP practice. Vanilla JS, no build step.

## Commands
- `npm test` – unit tests and question-bank validation (Node's built-in runner)
- `node --test tests/selector.test.js` – a single test file
- `npm run validate` – validate `data/` only (questions and vocabulary)
- `npm run serve` – serve at http://localhost:8080
- `npm run build:sw` – regenerate `sw-manifest.js` after changing any file in `js/`, `css/`, `icons/`, `index.html` or `manifest.webmanifest` (a test fails if it is stale)
- `npm run build` – assemble `dist/`, the folder that is published (only runtime files)
- `npm run icons` – regenerate PWA icons
- `node scripts/import-vocab.mjs <quizlet-export.txt> [--dry]` – import vocabulary (see below)
- `node scripts/normalize-tags.mjs [--dry]` – merge alias tags in the question files

## Adding questions
Add or edit `data/questions/<domain>.json` (shape: spec section 3.1), update `counts` and bump `dataVersion` in `data/manifest.json`, then run `npm test`. Question ids must never change.

## Vocabulary
Export a Quizlet set as text (one `term<TAB>definition` per line) and run `node scripts/import-vocab.mjs <file>`. Only the term and the meaning are kept (everything after the first ` · `, such as phonetics and part of speech, is dropped). Re-importing keeps the ids of words already in `data/vocab.json`, so learning progress is not lost; use `--dry` to preview. Tags in the question files are merged through the alias table in `js/logic/tags.js`.

### Vocabulary links
`node scripts/build-vocab-links.mjs` regenerates `data/vocab-links.json` from the question bank: for each word the domains, tags and up to 5 example questions that use it, plus the recurring question patterns from `js/vocab/patterns.js`. Re-run it after adding questions or words.

## Exam plan and progress
Home shows a countdown and today's goals (new words, questions, a mock exam on the suggested days). The exam date is set in Settings (default 2026-12-23). Goals are recomputed daily from what is still unmastered, so a skipped day raises the next goal. Progress bars (words and questions mastered/seen, by domain) are on Home, Vocab and Stats.

## Sync across devices (Firebase)
Sync is off until you add a Firebase config. One-time setup:
1. Firebase console → create a project → Build → **Firestore Database** (production mode) and Build → **Authentication** → enable **Google**.
2. Authentication → Settings → Authorized domains: add `linhhaicot.github.io`.
3. Firestore → Rules: paste `firestore.rules` from this repo and publish.
4. Project settings → Your apps → Web app → copy the config into `js/sync/firebase-config.js` (`export const firebaseConfig = { ... }`), run `npm run build:sw`, commit and push.
5. On each device: Settings → Sync → **Sign in with Google**.

Data per user: `users/{uid}/vocab|stats|attempts` and `meta/settings` (exam date). Each sync pulls the cloud copy and merges per item (the newer `lastSeen` wins; attempts are a union), then pushes only what is newer locally. Nothing is deleted by a merge. "Delete all progress" also deletes the cloud copy when signed in. Per-question answer rows are not synced, so "Accuracy by domain" on Stats reflects only sessions done on that device; mastery, wrong-answer review and vocabulary levels are fully synced.

## CI/CD (GitHub Actions)
`.github/workflows/ci-cd.yml`:
- **test** (every push and pull request): `npm test`, `npm run validate`, a check that `sw-manifest.js` is up to date (`npm run build:sw` then `git diff --exit-code`), and `npm run build`.
- **deploy** (only on pushes to `main`, and only after `test` passes): publishes `dist/` to GitHub Pages.

One-time setup: repository Settings → Pages → Source: **GitHub Actions**. Always run `npm run build:sw` and commit before pushing shell changes, otherwise CI fails.

## Docs
Spec: `docs/superpowers/specs/`. Plan: `docs/superpowers/plans/`. Manual checks: `docs/manual-checklist.md`.
