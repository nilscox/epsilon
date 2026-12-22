import { CARD, type Card, type PdfDocument, MM } from './draw.ts';

export type Flip = 'short' | 'long';
export interface Offset {
  x: number;
  y: number;
}

// Cards of a deck are all the same size; a size must tile the 3 × 3 grid of full cards (a half card makes 3 × 6).
export interface Deck {
  size: { width: number; height: number };
  cards: Card[];
}

interface Grid {
  columns: number;
  rows: number;
  width: number;
  height: number;
}

const PAGE = { width: 210, height: 297 };
const NO_OFFSET: Offset = { x: 0, y: 0 };
const AREA = { width: 3 * CARD.width, height: 3 * CARD.height };
const ORIGIN = {
  x: (PAGE.width - AREA.width) / 2,
  y: (PAGE.height - AREA.height) / 2,
};

// One recto page then one verso page per sheet, to be printed double-sided. Each deck starts on a new sheet.
export function writeSheets(doc: PdfDocument, decks: Deck[], flip: Flip, versoOffset: Offset, versoCutLines: boolean) {
  let sheets = 0;

  for (const deck of decks) {
    const grid = {
      columns: AREA.width / deck.size.width,
      rows: AREA.height / deck.size.height,
      ...deck.size,
    };

    if (!Number.isInteger(grid.columns) || !Number.isInteger(grid.rows)) {
      throw new Error(
        `Cards of ${deck.size.width} × ${deck.size.height} mm do not tile the ${AREA.width} × ${AREA.height} mm grid`,
      );
    }

    const perSheet = grid.columns * grid.rows;

    for (let start = 0; start < deck.cards.length; start += perSheet) {
      const sheet = deck.cards.slice(start, start + perSheet);

      sheets++;
      doc.addPage({ size: 'A4', layout: 'portrait', margin: 0 });
      drawCutLines(doc, grid, NO_OFFSET);
      sheet.forEach((card, slot) => drawInSlot(doc, grid, slot, card.recto, NO_OFFSET));

      doc.addPage({ size: 'A4', layout: 'portrait', margin: 0 });
      if (versoCutLines) {
        drawCutLines(doc, grid, versoOffset);
      }

      sheet.forEach((card, slot) => drawInSlot(doc, grid, versoSlot(grid, slot, flip), card.verso, versoOffset));
    }
  }

  return sheets;
}

// Slot of the card on the back of the sheet: mirrored along the flip axis so both faces line up.
function versoSlot(grid: Grid, slot: number, flip: Flip) {
  const row = Math.floor(slot / grid.columns);
  const column = slot % grid.columns;

  return flip === 'long' ? row * grid.columns + (grid.columns - 1 - column) : (grid.rows - 1 - row) * grid.columns + column;
}

function drawInSlot(doc: PdfDocument, grid: Grid, slot: number, draw: (doc: PdfDocument) => void, offset: Offset) {
  doc.save();
  doc.scale(MM);
  doc.translate(
    ORIGIN.x + offset.x + (slot % grid.columns) * grid.width,
    ORIGIN.y + offset.y + Math.floor(slot / grid.columns) * grid.height,
  );
  draw(doc);
  doc.restore();
}

function drawCutLines(doc: PdfDocument, grid: Grid, offset: Offset) {
  doc.save();
  doc.scale(MM);
  doc.translate(offset.x, offset.y);
  doc.lineWidth(0.3).strokeColor('#bbb').dash(1.5, { space: 1.5 });

  for (let row = 0; row <= grid.rows; row++) {
    const y = ORIGIN.y + row * grid.height;

    doc
      .moveTo(ORIGIN.x, y)
      .lineTo(ORIGIN.x + AREA.width, y)
      .stroke();
  }

  for (let column = 0; column <= grid.columns; column++) {
    const x = ORIGIN.x + column * grid.width;

    doc
      .moveTo(x, ORIGIN.y)
      .lineTo(x, ORIGIN.y + AREA.height)
      .stroke();
  }

  doc.restore();
}
