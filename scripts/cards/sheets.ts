import { CARD, type Card, type PdfDocument, MM } from './draw.ts';

export type Flip = 'short' | 'long';

const PAGE = { width: 297, height: 210 };
const GRID = { columns: 4, rows: 2 };
const ORIGIN = {
  x: (PAGE.width - GRID.columns * CARD.width) / 2,
  y: (PAGE.height - GRID.rows * CARD.height) / 2,
};
const PER_SHEET = GRID.columns * GRID.rows;

// One recto page then one verso page per sheet, to be printed double-sided. Each deck starts on a new sheet.
export function writeSheets(doc: PdfDocument, decks: Card[][], flip: Flip) {
  let sheets = 0;

  for (const deck of decks) {
    for (let start = 0; start < deck.length; start += PER_SHEET) {
      const sheet = deck.slice(start, start + PER_SHEET);

      sheets++;
      doc.addPage();
      drawCutLines(doc);
      sheet.forEach((card, slot) => drawInSlot(doc, slot, card.recto));

      doc.addPage();
      sheet.forEach((card, slot) => drawInSlot(doc, versoSlot(slot, flip), card.verso));
    }
  }

  return sheets;
}

// Slot of the card on the back of the sheet: mirrored along the flip axis so both faces line up.
function versoSlot(slot: number, flip: Flip) {
  const row = Math.floor(slot / GRID.columns);
  const column = slot % GRID.columns;

  return flip === 'short' ? row * GRID.columns + (GRID.columns - 1 - column) : (GRID.rows - 1 - row) * GRID.columns + column;
}

function drawInSlot(doc: PdfDocument, slot: number, draw: (doc: PdfDocument) => void) {
  doc.save();
  doc.scale(MM);
  doc.translate(ORIGIN.x + (slot % GRID.columns) * CARD.width, ORIGIN.y + Math.floor(slot / GRID.columns) * CARD.height);
  draw(doc);
  doc.restore();
}

function drawCutLines(doc: PdfDocument) {
  doc.save();
  doc.scale(MM);
  doc.lineWidth(0.3).strokeColor('#555').dash(1.5, { space: 1.5 });

  for (let row = 0; row <= GRID.rows; row++) {
    const y = ORIGIN.y + row * CARD.height;

    doc
      .moveTo(ORIGIN.x, y)
      .lineTo(ORIGIN.x + GRID.columns * CARD.width, y)
      .stroke();
  }

  for (let column = 0; column <= GRID.columns; column++) {
    const x = ORIGIN.x + column * CARD.width;

    doc
      .moveTo(x, ORIGIN.y)
      .lineTo(x, ORIGIN.y + GRID.rows * CARD.height)
      .stroke();
  }

  doc.restore();
}
