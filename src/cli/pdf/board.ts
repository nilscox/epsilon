import { formatNumber } from '../../typography.ts';
import { CARD, HALF_CARD, type PdfDocument, MM, textAt } from './draw.ts';

// One millimetre of play around a card.
const SLOT = { width: CARD.width + 1, height: CARD.height + 1 };
const HALF_SLOT = { width: HALF_CARD.width + 1, height: HALF_CARD.height + 1 };
const RADIUS = 3;
const DASH = { top: [2.5, 1.5], track: [2, 1.5] } as const;
interface ScoreRow {
  first: number;
  last: number;
}

// Serpentine score track: the top row runs left to right, the bottom row back from right to left.
const SCORE_ROWS: [ScoreRow, ScoreRow] = [
  { first: -6, last: 7 },
  { first: 8, last: 25 },
];
const SCORE_TRACK = { x: 10, y: 156, width: 277, rowHeight: 20, gap: 4 };
// The zero cell, where every pawn starts, has its own width; the other cells shrink geometrically away from zero,
// with the ratio that makes both rows fill the track.
const ZERO_WIDTH = 28;

// The board page, then a blank verso so that the sheets that follow keep their recto/verso alternation.
export function writeBoard(doc: PdfDocument) {
  doc.addPage();
  doc.save();
  doc.scale(MM);
  drawBoard(doc);
  drawScoreTrack(doc);
  doc.restore();
  doc.addPage();

  return 2;
}

function slot(doc: PdfDocument, x: number, y: number, dash: readonly [number, number], width = 0.4, size = SLOT) {
  doc.lineWidth(width).dash(dash[0], { space: dash[1] }).roundedRect(x, y, size.width, size.height, RADIUS).stroke();
}

function label(doc: PdfDocument, text: string, x: number, y: number, size: number, bold = true) {
  textAt(doc, text, x, y, size, { bold, align: 'center' });
}

function drawBoard(doc: PdfDocument) {
  doc.strokeColor('black').fillColor('black');

  slot(doc, 10, 10, DASH.top, 1);
  slot(doc, 81, 10, DASH.top);
  slot(doc, 223, 10, DASH.top);
  label(doc, 'CARTE VALEUR', 42, 53, 5);
  label(doc, 'INDICE', 113, 53, 5);
  label(doc, 'MODIFICATEUR', 255, 50, 5);
  label(doc, 'ACTIF', 255, 56, 5);

  doc.lineWidth(0.4).undash().roundedRect(10, 103, 277, 48, RADIUS).stroke();
  slot(doc, 60, 104.5, DASH.track, 0.4, HALF_SLOT);
  slot(doc, 174, 104.5, DASH.track, 0.4, HALF_SLOT);

  doc.lineWidth(0.9).undash();
  for (const x of [92, 206]) {
    doc.moveTo(x, 103).lineTo(x, 151).stroke();
  }

  doc.fillColor('white');
  for (const x of [68, 182]) {
    doc.rect(x, 120.5, 48, 10).fill();
  }

  doc.fillColor('black');
  label(doc, 'BORNE MOYENNE', 92, 127, 4.6);
  label(doc, 'BORNE ÉTROITE', 206, 127, 4.6);

  for (const [x, name] of [
    [35, 'LARGE'],
    [149, 'MOYEN'],
    [262.5, 'ÉTROIT'],
  ] as const) {
    label(doc, 'PALIER', x, 123, 4, false);
    label(doc, name, x, 132, 7.5);
  }
}

function drawScoreTrack(doc: PdfDocument) {
  const width = scoreCellWidth(scoreRatio());

  SCORE_ROWS.forEach((row, index) => {
    const y = SCORE_TRACK.y + index * (SCORE_TRACK.rowHeight + SCORE_TRACK.gap);
    const leftToRight = index % 2 === 0;
    let x = leftToRight ? SCORE_TRACK.x : SCORE_TRACK.x + SCORE_TRACK.width;

    for (let score = row.first; score <= row.last; score++) {
      const cell = width(score);
      const left = leftToRight ? x : x - cell;

      if (score === 0) {
        doc.fillColor('#e6e6e6').rect(left, y, cell, SCORE_TRACK.rowHeight).fill().fillColor('black');
      }

      doc.lineWidth(0.4).undash().rect(left, y, cell, SCORE_TRACK.rowHeight).stroke();
      label(doc, formatNumber(score), left + cell / 2, y + SCORE_TRACK.rowHeight - 2.8, 4.5);
      x = leftToRight ? x + cell : x - cell;
    }
  });

  // A small arrow in the gap, from the last cell of the top row down to the first one of the bottom row.
  const [firstRow, lastRow] = SCORE_ROWS;
  const arrowX = SCORE_TRACK.x + SCORE_TRACK.width - Math.min(width(firstRow.last), width(lastRow.first)) / 2;
  const arrowY = SCORE_TRACK.y + SCORE_TRACK.rowHeight + SCORE_TRACK.gap / 2;

  doc
    .fillColor('#777')
    .polygon([arrowX - 1.5, arrowY - 1], [arrowX + 1.5, arrowY - 1], [arrowX, arrowY + 1])
    .fill()
    .fillColor('black');
}

// Width of a cell, in mm, for a ratio between the widths of two neighbouring cells.
function scoreCellWidth(ratio: number) {
  const [, lastRow] = SCORE_ROWS;
  const relative = (score: number) => ratio ** Math.abs(score);
  const scale = SCORE_TRACK.width / rowLength(lastRow, relative);

  return (score: number) => (score === 0 ? ZERO_WIDTH : scale * relative(score));
}

// The ratio for which the first row, zero included, is as long as the last one.
function scoreRatio() {
  const [firstRow] = SCORE_ROWS;
  const gap = (ratio: number) => rowLength(firstRow, scoreCellWidth(ratio)) - SCORE_TRACK.width;
  let low = 0.5;
  let high = 1;

  if (gap(low) < 0 || gap(high) > 0) {
    throw new Error('No ratio fills both rows of the score track');
  }

  for (let step = 0; step < 50; step++) {
    const middle = (low + high) / 2;

    if (gap(middle) > 0) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return low;
}

function rowLength(row: ScoreRow, width: (score: number) => number) {
  let length = 0;

  for (let score = row.first; score <= row.last; score++) {
    length += width(score);
  }

  return length;
}
