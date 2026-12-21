import { CARD, type Card, type Doc, MM } from './draw.ts';

export type Flip = 'short' | 'long';

const PAGE = { width: 297, height: 210 };
const GRID = { cols: 4, rows: 2 };
const ORIGIN = {
  x: (PAGE.width - GRID.cols * CARD.width) / 2,
  y: (PAGE.height - GRID.rows * CARD.height) / 2,
};
const PER_SHEET = GRID.cols * GRID.rows;

// One recto page then one verso page per sheet, to be printed double-sided. Each deck starts on a new sheet.
export function writeSheets(doc: Doc, decks: Card[][], flip: Flip) {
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
  const row = Math.floor(slot / GRID.cols);
  const col = slot % GRID.cols;

  return flip === 'short' ? row * GRID.cols + (GRID.cols - 1 - col) : (GRID.rows - 1 - row) * GRID.cols + col;
}

function drawInSlot(doc: Doc, slot: number, draw: (doc: Doc) => void) {
  doc.save();
  doc.scale(MM);
  doc.translate(ORIGIN.x + (slot % GRID.cols) * CARD.width, ORIGIN.y + Math.floor(slot / GRID.cols) * CARD.height);
  draw(doc);
  doc.restore();
}

function drawCutLines(doc: Doc) {
  doc.save();
  doc.scale(MM);
  doc.lineWidth(0.3).strokeColor('#555').dash(1.5, { space: 1.5 });

  for (let row = 0; row <= GRID.rows; row++) {
    const y = ORIGIN.y + row * CARD.height;
    doc
      .moveTo(ORIGIN.x, y)
      .lineTo(ORIGIN.x + GRID.cols * CARD.width, y)
      .stroke();
  }

  for (let col = 0; col <= GRID.cols; col++) {
    const x = ORIGIN.x + col * CARD.width;
    doc
      .moveTo(x, ORIGIN.y)
      .lineTo(x, ORIGIN.y + GRID.rows * CARD.height)
      .stroke();
  }

  doc.restore();
}
