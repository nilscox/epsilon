import { fileURLToPath } from 'node:url';

export type PdfDocument = PDFKit.PDFDocument;

// Candidate font sizes, from the largest to the smallest.
export type Sizes = readonly number[];

export interface Card {
  recto: (doc: PdfDocument) => void;
  verso: (doc: PdfDocument) => void;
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

export function registerFonts(doc: PdfDocument) {
  doc.registerFont('regular', fonts.regular);
  doc.registerFont('bold', fonts.bold);
}

export function frame(doc: PdfDocument, double = false) {
  doc.lineWidth(0.3).strokeColor('black').undash();
  doc.roundedRect(3, 3, CARD.width - 6, CARD.height - 6, 2.5).stroke();

  if (double) {
    doc.roundedRect(4.5, 4.5, CARD.width - 9, CARD.height - 9, 1.5).stroke();
  }
}

// Single line of text whose baseline is at y. x is the left, center or right edge depending on the alignment.
export function textAt(doc: PdfDocument, text: string, x: number, y: number, size: number, options: TextOptions = {}) {
  const { bold = false, align = 'left' } = options;

  setFont(doc, size, bold);

  const width = doc.widthOfString(text);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;

  doc.text(text, left, y, { baseline: 'alphabetic', lineBreak: false });
}

export function centerLine(doc: PdfDocument, text: string, centerY: number, size: number, bold = false) {
  textAt(doc, text, CARD.width / 2, centerY + (size * CAP_HEIGHT) / 2, size, { bold, align: 'center' });
}

export function fitWidth(doc: PdfDocument, text: string, width: number, sizes: Sizes, bold = false) {
  const fits = (size: number) => {
    setFont(doc, size, bold);
    return doc.widthOfString(text) <= width;
  };

  const size = sizes.find(fits);

  if (size === undefined) {
    throw new Error(`Text does not fit: ${text.slice(0, 60)}`);
  }

  return size;
}

export function paragraph(doc: PdfDocument, text: string, box: Box, sizes: Sizes, options: ParagraphOptions = {}) {
  const { bold = false, align = 'center', valign = 'middle' } = options;

  const measure = (size: number) => {
    setFont(doc, size, bold);
    return doc.heightOfString(text, { width: box.width, lineGap: size * LINE_GAP });
  };

  const size = sizes.find((candidate) => measure(candidate) <= box.height);

  if (size === undefined) {
    throw new Error(`Text does not fit: ${text.slice(0, 60)}`);
  }

  const height = measure(size);

  setFont(doc, size, bold);
  doc.text(text, box.x, valign === 'middle' ? box.y + (box.height - height) / 2 : box.y, {
    width: box.width,
    align,
    lineGap: size * LINE_GAP,
  });
}

export function numberLabel(doc: PdfDocument, label: string) {
  textAt(doc, label, CARD.width - 6.5, CARD.height - 6, 3.6, { bold: true, align: 'right' });
}

function setFont(doc: PdfDocument, size: number, bold: boolean) {
  doc
    .font(bold ? 'bold' : 'regular')
    .fontSize(size)
    .fillColor('black');
}
