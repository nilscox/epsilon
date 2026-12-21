import { CARD, type PdfDocument, MM, textAt } from './cards/draw.ts';

// One millimetre of play around a card.
const SLOT = { width: CARD.width + 1, height: CARD.height + 1 };
const RADIUS = 3;
const DASH = { top: [2.5, 1.5], track: [2, 1.5] } as const;

// The board page, then a blank verso so that the sheets that follow keep their recto/verso alternation.
export function writeBoard(doc: PdfDocument) {
  doc.addPage();
  doc.save();
  doc.scale(MM);
  drawBoard(doc);
  doc.restore();
  doc.addPage();

  return 2;
}

function slot(doc: PdfDocument, x: number, y: number, dash: readonly [number, number], width = 0.4) {
  doc.lineWidth(width).dash(dash[0], { space: dash[1] }).roundedRect(x, y, SLOT.width, SLOT.height, RADIUS).stroke();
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

  doc.lineWidth(0.4).undash().roundedRect(10, 105, 277, 95, RADIUS).stroke();
  slot(doc, 60, 108, DASH.track);
  slot(doc, 174, 108, DASH.track);

  doc.lineWidth(0.9).undash();
  for (const x of [92, 206]) {
    doc.moveTo(x, 105).lineTo(x, 200).stroke();
  }

  doc.fillColor('white');
  for (const x of [68, 182]) {
    doc.rect(x, 143.5, 48, 10).fill();
  }

  doc.fillColor('black');
  label(doc, 'BORNE MOYENNE', 92, 150, 4.6);
  label(doc, 'BORNE ÉTROITE', 206, 150, 4.6);

  for (const [x, name] of [
    [35, 'LARGE'],
    [149, 'MOYEN'],
    [262.5, 'ÉTROIT'],
  ] as const) {
    label(doc, 'PALIER', x, 146, 4, false);
    label(doc, name, x, 155, 7.5);
  }
}
