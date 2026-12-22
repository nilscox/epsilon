import type { cards, modifiers } from '../../database/schema.ts';
import { boundUnit, formatNumber, formatValue, glueFrenchPunctuation } from '../../typography.ts';
import {
  type Sizes,
  CARD,
  type Card,
  HALF_CARD,
  type PdfDocument,
  centerLine,
  fitWidth,
  numberLabel,
  paragraph,
} from './draw.ts';

const QUESTION_SIZES: Sizes = [5.5, 5, 4.5, 4, 3.6, 3.2];
const HINT_SIZES: Sizes = [5, 4.6, 4.2, 3.8, 3.4, 3.1, 2.8];
const BIG_SIZES: Sizes = [12, 11, 10, 9, 8, 7, 6, 5, 4];
const BOUND_SIZES: Sizes = [10, 9, 8, 7, 6, 5, 4];
type CardRow = typeof cards.$inferSelect;
type ModifierRow = typeof modifiers.$inferSelect;

const BOUND_TITLES = { narrow: 'BORNE ÉTROITE', medium: 'BORNE MOYENNE' };

export function questionCard(question: CardRow, label: string): Card {
  return {
    recto(doc) {
      paragraph(doc, glueFrenchPunctuation(question.question), { x: 6, y: 9, width: 51, height: 51 }, QUESTION_SIZES);

      // A date has no unit.
      if (question.unit !== '') {
        unitPill(doc, question.unit);
      }

      numberLabel(doc, label);
    },

    verso(doc) {
      const value = formatValue(question);
      const unit = question.unit;
      const bound = `± ${formatNumber(question.wideBound)} ${boundUnit(question, question.wideBound)}`;

      centerLine(doc, value, 33, fitWidth(doc, value, 51, BIG_SIZES, true), true);
      paragraph(doc, unit, { x: 6, y: 39.5, width: 51, height: 9 }, [4.5, 4, 3.5, 3]);
      doc.lineWidth(0.3).moveTo(14, 54).lineTo(49, 54).stroke();
      centerLine(doc, 'borne large', 59.5, 2.8);
      paragraph(doc, bound, { x: 6, y: 62, width: 51, height: 10 }, [5.5, 5, 4.5, 4, 3.5, 3]);
      numberLabel(doc, label);
    },
  };
}

export function hintCard(question: CardRow, label: string): Card {
  return {
    recto: (doc) => hiddenBack(doc, 'INDICE', label),

    verso(doc) {
      caption(doc, 'INDICE');
      paragraph(doc, glueFrenchPunctuation(question.hint), { x: 6, y: 16, width: 51, height: 60 }, HINT_SIZES);
      numberLabel(doc, label);
    },
  };
}

export function boundCard(kind: 'narrow' | 'medium', question: CardRow, label: string): Card {
  return {
    recto: (doc) => hiddenBack(doc, BOUND_TITLES[kind], label, HALF_CARD.height),

    verso(doc) {
      const bound = `± ${formatNumber(question[`${kind}Bound`])}`;

      centerLine(doc, BOUND_TITLES[kind], 7, 3.2, true);
      centerLine(doc, bound, 19, fitWidth(doc, bound, 51, BOUND_SIZES, true), true);
      paragraph(doc, boundUnit(question, question[`${kind}Bound`]), { x: 6, y: 26, width: 51, height: 8 }, [4.5, 4, 3.5, 3]);
      numberLabel(doc, label, HALF_CARD.height);
    },
  };
}

export function modifierCard(modifier: ModifierRow): Card {
  return {
    recto: (doc) => {
      centerLine(doc, 'MODIFICATEUR', CARD.height / 2, fitWidth(doc, 'MODIFICATEUR', 46, [6, 5, 4], true), true);
    },

    verso(doc) {
      paragraph(doc, modifier.name, { x: 6, y: 8, width: 51, height: 20 }, [6.5, 6, 5.5, 5, 4.5, 4], { bold: true });
      doc.lineWidth(0.3).moveTo(24, 32).lineTo(39, 32).stroke();
      paragraph(
        doc,
        glueFrenchPunctuation(modifier.description),
        { x: 6, y: 37, width: 51, height: 42 },
        [4.4, 4.2, 4, 3.8, 3.6, 3.4, 3.2, 3, 2.8],
        { align: 'left', valign: 'top' },
      );

      if (modifier.minPlayers > 2) {
        centerLine(doc, `${modifier.minPlayers} JOUEURS ET PLUS`, 83, 3.2, true);
      }
    },
  };
}

function hiddenBack(doc: PdfDocument, title: string, label: string, cardHeight = CARD.height) {
  centerLine(doc, title, cardHeight / 2, fitWidth(doc, title, 48, [7, 6, 5, 4], true), true);
  numberLabel(doc, label, cardHeight);
}

function caption(doc: PdfDocument, text: string) {
  centerLine(doc, text, 10, 3.2, true);
}

function unitPill(doc: PdfDocument, unit: string) {
  const size = fitWidth(doc, unit, 44, [4.5, 4, 3.5, 3, 2.5]);
  const width = doc.widthOfString(unit) + 8;
  const height = size * 1.25 + 3;

  doc
    .lineWidth(0.3)
    .roundedRect((CARD.width - width) / 2, 71 - height / 2, width, height, height / 2)
    .stroke();
  centerLine(doc, unit, 71, size);
}
