import { CARD, type Card, type PdfDocument, textAt } from './draw.ts';

export function memoCards(): Card[] {
  return Array.from({ length: 9 }, (): Card => ({ recto: scoring, verso: actions }));
}

function scoring(doc: PdfDocument) {
  const [lowConfidence, mediumConfidence, highConfidence] = [24.2, 38.5, 52.8] as const;
  const center = (text: string, x: number, y: number, size: number, bold = false) =>
    textAt(doc, text, x, y, size, { bold, align: 'center' });

  center('BARÈME', CARD.width / 2, 9, 5, true);

  (
    [
      ['Peu', lowConfidence],
      ['Assez', mediumConfidence],
    ] as const
  ).forEach(([word, x]) => {
    center(word, x, 19, 2.6, true);
    center('confiant', x, 22.5, 2.6, true);
  });
  center('Certain', highConfidence, 21, 2.6, true);

  (
    [
      [lowConfidence, '0'],
      [mediumConfidence, '−1'],
      [highConfidence, '−3'],
    ] as const
  ).forEach(([x, points], i) => {
    center(`palier ×${i + 1}`, x, 29.3, 2.6);
    center(points, x, 37.3, 3.2);
  });

  textAt(doc, 'Réussite', 4, 29.3, 2.8, { bold: true });
  textAt(doc, 'Échec', 4, 37.3, 2.8, { bold: true });

  const lines: [string, number, boolean][] = [
    ['Valeur des paliers', 48, true],
    ['étroit = 3 · moyen = 2 · large = 1', 52.5, false],
    ['Réussite', 59, true],
    ['écart inférieur ou égal à la', 63.5, false],
    ['borne du palier', 67.5, false],
    ['Bonus', 74, true],
    ['+1 par carte non regardée (max +3)', 78.5, false],
  ];

  for (const [text, y, bold] of lines) {
    textAt(doc, text, 3, y, 2.8, { bold });
  }

  doc.lineWidth(0.3).strokeColor('black').undash();
  doc.rect(3, 14, 57, 27).stroke();

  for (const y of [24, 32]) {
    doc.moveTo(3, y).lineTo(60, y).stroke();
  }

  for (const x of [17, 31.3, 45.7]) {
    doc.moveTo(x, 14).lineTo(x, 41).stroke();
  }
}

function actions(doc: PdfDocument) {
  textAt(doc, '1 ACTION PAR TOUR', CARD.width / 2, 9, 4.4, { bold: true, align: 'center' });

  const items: [string, string[]][] = [
    ['1. Regarder une carte', ['indice, borne étroite ou moyenne,', 'en secret']],
    ['2. Interroger un initié', ['comparer la valeur à un nombre', '(1 question par manche)']],
    ['3. Demander une estimation', ['un joueur non exposé donne', 'son estimation actuelle']],
    ['4. S’exposer', ['noter estimation + palier, voir la', 'valeur réelle, devenir initié']],
  ];

  items.forEach(([title, details], i) => {
    const y = 18 + i * 13;

    textAt(doc, title, 3, y, 3.2, { bold: true });
    details.forEach((detail, j) => textAt(doc, detail, 6, y + 4.5 + j * 4, 2.8));
  });

  textAt(doc, 'À tout moment, gratuit :', 3, 77, 2.8, { bold: true });
  textAt(doc, 'changer estimation, palier, confiance', 3, 81.5, 2.8);
}
