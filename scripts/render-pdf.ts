// Usage: pnpm render-pdf <questions.jsonl> <modifiers.jsonl> [--out=dist/epsilon.pdf] [--flip=short|long]
// --flip is the flip edge of the landscape sheet when printing double-sided: "short" turns it like a book page, "long" like a calendar.

import { createWriteStream, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { finished } from 'node:stream/promises';
import { parseArgs } from 'node:util';

import PDFDocument from 'pdfkit';

import { writeBoard } from './board.ts';
import { registerFonts } from './cards/draw.ts';
import { boundCard, hintCard, modifierCard, questionCard } from './cards/faces.ts';
import { memoCards } from './cards/memos.ts';
import { type Flip, writeSheets } from './cards/sheets.ts';
import { readCards, readModifiers } from './read-data.ts';

const USAGE = 'Usage: pnpm render-pdf <questions.jsonl> <modifiers.jsonl> [--out=dist/epsilon.pdf] [--flip=short|long]';

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'dist/epsilon.pdf' },
      flip: { type: 'string', default: 'short' },
    },
  });
  const [questionsFile, modifiersFile] = positionals;

  if (!questionsFile || !modifiersFile || (values.flip !== 'short' && values.flip !== 'long')) {
    throw new Error(USAGE);
  }

  const flip: Flip = values.flip;
  const formatter = new Intl.NumberFormat('fr', { maximumFractionDigits: 10 });
  const format = (n: number) => formatter.format(n).replace(/[\u202f\u00a0]/g, '\u00a0');

  const questions = readCards(questionsFile);
  const modifiers = readModifiers(modifiersFile);
  const digits = Math.max(2, String(questions.length).length);
  const label = (index: number) => String(index + 1).padStart(digits, '0');

  const decks = [
    questions.map((question, i) => questionCard(question, label(i), format)),
    questions.map((question, i) => hintCard(question, label(i))),
    questions.map((question, i) => boundCard('narrow', question, label(i), format)),
    questions.map((question, i) => boundCard('medium', question, label(i), format)),
    modifiers.map(modifierCard),
    memoCards(),
  ];

  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    autoFirstPage: false,
    info: { Title: 'Epsilon' },
  });

  mkdirSync(dirname(values.out), { recursive: true });

  const stream = createWriteStream(values.out);

  doc.pipe(stream);
  registerFonts(doc);

  const pages = writeBoard(doc) + writeSheets(doc, decks, flip) * 2;

  doc.end();
  await finished(stream);

  console.log(`${questions.length} questions, ${modifiers.length} modifiers, ${pages} pages in ${values.out}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
