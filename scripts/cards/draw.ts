import { fileURLToPath } from 'node:url';

export type Doc = PDFKit.PDFDocument;

// Candidate font sizes, from the largest to the smallest (never empty, so there is always a smallest one).
export type Sizes = readonly [number, ...number[]];

export interface Card {
  recto: (doc: Doc) => void;
  verso: (doc: Doc) => void;
}

export const MM = 72 / 25.4;
export const CARD = { width: 63, height: 88 };

interface TextOptions {
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ParagraphOptions extends TextOptions {
  valign?: 'top' | 'middle';
}

const CAP_HEIGHT = 0.714; // Noto Sans, in em
const LINE_GAP = 0.2; // in em

const fonts = {
  regular: fileURLToPath(import.meta.resolve('@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff')),
  bold: fileURLToPath(import.meta.resolve('@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff')),
};

export function registerFonts(doc: Doc) {
  doc.registerFont('regular', fonts.regular);
  doc.registerFont('bold', fonts.bold);
}

export function frame(doc: Doc, double = false) {
  doc.lineWidth(0.3).strokeColor('black').undash();
  doc.roundedRect(3, 3, CARD.width - 6, CARD.height - 6, 2.5).stroke();

  if (double) {
    doc.roundedRect(4.5, 4.5, CARD.width - 9, CARD.height - 9, 1.5).stroke();
  }
}

// Single line of text whose baseline is at y. x is the left, center or right edge depending on the alignment.
export function textAt(doc: Doc, text: string, x: number, y: number, size: number, options: TextOptions = {}) {
  const { bold = false, align = 'left' } = options;

  setFont(doc, size, bold);

  const width = doc.widthOfString(text);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;

  doc.text(text, left, y, { baseline: 'alphabetic', lineBreak: false });
}

export function centerLine(doc: Doc, text: string, cy: number, size: number, bold = false) {
  textAt(doc, text, CARD.width / 2, cy + (size * CAP_HEIGHT) / 2, size, { bold, align: 'center' });
}

export function fitWidth(doc: Doc, text: string, width: number, sizes: Sizes, bold = false) {
  const fits = (size: number) => {
    setFont(doc, size, bold);
    return doc.widthOfString(text) <= width;
  };

  return sizes.find(fits) ?? sizes.at(-1) ?? sizes[0];
}

export function paragraph(doc: Doc, text: string, box: Box, sizes: Sizes, options: ParagraphOptions = {}) {
  const { bold = false, align = 'center', valign = 'middle' } = options;

  const measure = (size: number) => {
    setFont(doc, size, bold);
    return doc.heightOfString(text, { width: box.width, lineGap: size * LINE_GAP });
  };

  const size = sizes.find((s) => measure(s) <= box.height) ?? sizes.at(-1) ?? sizes[0];
  const height = measure(size);

  if (height > box.height) {
    console.warn(`Text does not fit: ${text.slice(0, 60)}`);
  }

  setFont(doc, size, bold);
  doc.text(text, box.x, valign === 'middle' ? box.y + (box.height - height) / 2 : box.y, {
    width: box.width,
    align,
    lineGap: size * LINE_GAP,
  });
}

export function numberLabel(doc: Doc, label: string) {
  textAt(doc, label, CARD.width - 6.5, CARD.height - 6, 3.6, { bold: true, align: 'right' });
}

function setFont(doc: Doc, size: number, bold: boolean) {
  doc
    .font(bold ? 'bold' : 'regular')
    .fontSize(size)
    .fillColor('black');
}
