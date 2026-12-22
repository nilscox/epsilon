# CLAUDE.md

## Project

Epsilon: prototype of an estimation and uncertainty board game. Players estimate an objective value, pick a precision tier and a confidence level; scoring rewards calibration. `src/webapp/` is a static, phone-friendly webapp to browse the card data; `src/cli/` holds the command-line tools (card generation, PDF rendering), `src/database/` the drizzle schema, `vite/` the Vite plugins.

Data keys are in English, card text (question, hint, anecdote...) in French only. `data/` is gitignored on purpose: the SQLite database (`DATABASE_FILE`, schema pushed with `pnpm exec drizzle-kit push`), the latest `rules-v*.md` and `todo.md`.

## Commands

Package manager: **pnpm**. Before committing: `pnpm format && pnpm typecheck && pnpm lint`, plus `pnpm build` (or `pnpm render-pdf` for the PDF scripts): the first three pass with a wrong import extension. There is no test framework yet.

## Conventions

- Code and comments in English; game text (cards, rules, UI) in French, with typographic apostrophes (`’`).
- `row` / `stack` / `text-trim` are custom Tailwind utilities in `src/webapp/styles.css`: use them rather than repeating classes.
- `src/webapp/` runs in the browser and must not import Node code; `tsconfig.app.json` and `tsconfig.node.json` split the folders between browser and Node.
- File layout: constants and types first, then the exported code, then the local helpers.
- Comments only say what the code cannot: intent, a constraint, a non-obvious choice.
- File names in kebab-case. Full descriptive names, no abbreviations.
- Separate blocks of `const` from the statements around them with a blank line.
- Keep it simple: no extra complexity or configuration for an unlikely case.
- Fail loudly: throw on an invalid reply or a missing file instead of a fallback, a retry or a default value.
- A lint rule is turned off in `oxlint.config.ts`, with its reason, rather than worked around in the code.

## Admin

`pnpm admin` (`vite --mode admin`, port 5174) serves `src/admin/`, a local page to browse the whole database (review fields, provenance, hidden answers), edit the status and comment of a row, and its other game fields through the "Modifier" form of the expanded row: `vite/admin-api.ts` is a dev-server plugin and the admin is never built nor deployed.

## Webapp

Vite's root is `src/webapp/` (the `.env` and `dist/` stay at the repository root). `vite/game-data.ts` exposes the cards and modifiers of the database that are `reviewed` or `playtested` (drafts and rejected rows stay out, like in the PDF) (`DATABASE_FILE`) and the rules file (`RULES_FILE`), both from the environment or `.env`, as the `virtual:game-data` module. Only the game fields reach the bundle: no review comment nor provenance. Deploy under a prefix with `vite build --base=/public/path/`; the host must serve `index.html` for unknown paths.

## Card generation

`pnpm generate-question [--no-verify] "<question>"` asks an OpenAI-compatible API (strict `json_schema`, `src/cli/ai.ts`) to build a card and inserts it in the database as a `draft`, with its provenance (model, prompt hash, `guessRange`), then verifies it (unless `--no-verify`). Needs `AI_API_KEY`, `AI_BASE_URL`, `AI_GENERATION_MODEL`, `AI_VERIFICATION_MODEL`, `DATABASE_FILE` in `.env`; the models must search the web by themselves. The `.describe()`s in `src/cli/generate-question.ts` are the prompt for each field (bounds, hint, classification): change the rules there. `guessRange` is a reasoning step before the bounds; it is kept as `guessLow`/`guessHigh`.

`pnpm verify-card <number>` (`src/cli/verify.ts`) checks a draft: deterministic controls (ordered bounds, sources that are not a 404 or a network error, duplicate question, value found by the verifier within 5% of the card's) and a second model, different from the generator, that redoes the search. The card becomes `reviewed` when everything holds, otherwise it stays a `draft`; the report replaces its `comment`. A card is never rejected automatically.

## Printable cards

`pnpm render-pdf [--out=dist/epsilon.pdf] [--flip=short|long] [--offset-x=0] [--offset-y=0] [--verso-cut-lines]` renders the board (A4 landscape) and the reviewed or playtested cards of the database as A4 portrait pages (3 × 3 adjoining cards of 63 × 88 mm, 3 × 6 half cards for the bounds, recto and verso alternating). The offsets, in mm, shift the verso faces to make up for the printer's duplex shift. The font comes from `@fontsource/noto-sans` because pdfkit cannot pick a weight from the variable fonts used by the webapp.
