# PMP Practice PWA

Offline-installable app for daily PMP practice. Vanilla JS, no build step.

## Commands
- `npm test` – unit tests and question-bank validation (Node's built-in runner)
- `node --test tests/selector.test.js` – a single test file
- `npm run validate` – validate `data/` only
- `npm run serve` – serve at http://localhost:8080
- `npm run build:sw` – regenerate `sw-manifest.js` after changing any file in `js/`, `css/`, `icons/`, `index.html` or `manifest.webmanifest` (a test fails if it is stale)
- `npm run icons` – regenerate PWA icons

## Adding questions
Add or edit `data/questions/<domain>.json` (shape: spec section 3.1), update `counts` and bump `dataVersion` in `data/manifest.json`, then run `npm test`. Question ids must never change.

## Deploy (GitHub Pages)
Push to GitHub, then Settings → Pages → Deploy from branch → `main` / root. Run `npm run build:sw` and commit before pushing shell changes.

## Docs
Spec: `docs/superpowers/specs/`. Plan: `docs/superpowers/plans/`. Manual checks: `docs/manual-checklist.md`.
