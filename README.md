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

## CI/CD (GitHub Actions)
`.github/workflows/ci-cd.yml`:
- **test** (every push and pull request): `npm test`, `npm run validate`, a check that `sw-manifest.js` is up to date (`npm run build:sw` then `git diff --exit-code`), and `npm run build`.
- **deploy** (only on pushes to `main`, and only after `test` passes): publishes `dist/` to GitHub Pages.

One-time setup: repository Settings → Pages → Source: **GitHub Actions**. Always run `npm run build:sw` and commit before pushing shell changes, otherwise CI fails.

## Docs
Spec: `docs/superpowers/specs/`. Plan: `docs/superpowers/plans/`. Manual checks: `docs/manual-checklist.md`.
