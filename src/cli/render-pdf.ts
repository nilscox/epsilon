// Usage: pnpm render-pdf [--out=dist/epsilon.pdf] [--flip=short|long]
// Reads the cards and modifiers from DATABASE_FILE (from .env).
// --flip is the flip edge of the landscape sheet when printing double-sided: "short" turns it like a book page, "long" like a calendar.

import { createWriteStream, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { finished } from 'node:stream/promises';
import { parseArgs } from 'node:util';

import PDFDocument from 'pdfkit';

import { openDatabase } from '../database/client.ts';
import { selectPublishedCards, selectPublishedModifiers } from '../database/queries.ts';
import { writeBoard } from './pdf/board.ts';
import { registerFonts } from './pdf/draw.ts';
import { boundCard, hintCard, modifierCard, questionCard } from './pdf/faces.ts';
import { memoCards } from './pdf/memos.ts';
import { type Flip, writeSheets } from './pdf/sheets.ts';

const USAGE = 'Usage: pnpm render-pdf [--out=dist/epsilon.pdf] [--flip=short|long]';

async function main() {
  const { values } = parseArgs({
    options: {
      out: { type: 'string', default: 'dist/epsilon.pdf' },
      flip: { type: 'string', default: 'short' },
    },
  });

  if (values.flip !== 'short' && values.flip !== 'long') {
    throw new Error(USAGE);
  }

  const flip: Flip = values.flip;

  const database = openDatabase();
  const questions = await selectPublishedCards(database);
  const modifiers = await selectPublishedModifiers(database);

  database.$client.close();

  const digits = Math.max(2, ...questions.map(({ number }) => String(number).length));
  const label = (number: number) => String(number).padStart(digits, '0');

  const decks = [
    questions.map((question) => questionCard(question, label(question.number))),
    questions.map((question) => hintCard(question, label(question.number))),
    questions.map((question) => boundCard('narrow', question, label(question.number))),
    questions.map((question) => boundCard('medium', question, label(question.number))),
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
