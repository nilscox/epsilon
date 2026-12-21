# CLAUDE.md

## Project

Epsilon: prototype of an estimation and uncertainty board game. Players estimate an objective value, pick a precision tier and a confidence level; scoring rewards calibration. `src/` is a static, phone-friendly webapp to browse the card data.

Data keys are in English, card text (question, hint, anecdote...) in French only. `data/` is gitignored on purpose: `data.jsonl` (cards), `modifiers.jsonl`, the latest `rules-v*.md` and `todo.md`.

## Commands

Package manager: **pnpm**. Before committing: `pnpm format && pnpm typecheck && pnpm lint`, plus `pnpm build` (or `pnpm render-pdf` for the PDF scripts): the first three pass with a wrong import extension. There is no test framework yet.

## Conventions

- Code and comments in English; game text (cards, rules, UI) in French, with typographic apostrophes (`’`).
- `row` / `stack` are custom Tailwind utilities (flex row / column) in `src/styles.css`: use them rather than repeating flex classes.
- `shared/` holds the code used by both the scripts and the webapp (card schema, French typography).
- File layout: constants and types first, then the exported code, then the local helpers.
- Comments only say what the code cannot: intent, a constraint, a non-obvious choice.
- File names in kebab-case. Full descriptive names, no abbreviations.
- Separate blocks of `const` from the statements around them with a blank line.
- Keep it simple: no extra complexity or configuration for an unlikely case.
- Fail loudly: throw on an invalid reply or a missing file instead of a fallback, a retry or a default value.
- A lint rule is turned off in `oxlint.config.ts`, with its reason, rather than worked around in the code.

## Webapp

`scripts/vite-plugin-game-data.ts` exposes the data and the rules file as the `virtual:game-data` module. The rules file comes from `RULES_FILE` (environment or `.env`), e.g. `RULES_FILE=data/rules-v4.md pnpm build`. Deploy under a prefix with `vite build --base=/public/path/`; the host must serve `index.html` for unknown paths.

## Card generation

`pnpm generate-question "<question>" >> data/data.jsonl` asks an OpenAI-compatible API (strict `json_schema`) to build a card. Needs `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` in `.env`; the model must search the web by itself. The `.describe()`s in `shared/schema.ts` are the prompt for each field (bounds, hint, classification): change the rules there. `guessRange` is a reasoning field of the generator only, dropped from the card.

## Printable cards

`pnpm render-pdf data/data.jsonl data/modifiers.jsonl [--out=dist/epsilon.pdf] [--flip=short|long]` renders the board and the cards as A4 landscape pages (4 × 2 cards of 63 × 88 mm, recto and verso alternating). The font comes from `@fontsource/noto-sans` because pdfkit cannot pick a weight from the variable fonts used by the webapp.
