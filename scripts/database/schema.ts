import { integer, real, snakeCase, text } from 'drizzle-orm/sqlite-core';

import { DOMAINS, FAMILIARITIES, KINDS, STATUSES } from '../../shared/schema.ts';

const timestamps = {
  createdAt: integer({ mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer({ mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
};

const review = {
  status: text({ enum: STATUSES }).notNull().default('draft'),
  comment: text(),
};

export const cards = snakeCase.table('cards', {
  id: text().primaryKey(),
  // Printed on the card: a table has no natural order.
  number: integer().notNull().unique(),
  question: text().notNull(),
  value: real().notNull(),
  unit: text().notNull(),
  domain: text({ enum: DOMAINS }).notNull(),
  kind: text({ enum: KINDS }).notNull(),
  familiarity: text({ enum: FAMILIARITIES }).notNull(),
  hint: text().notNull(),
  narrowBound: real().notNull(),
  mediumBound: real().notNull(),
  wideBound: real().notNull(),
  anecdote: text().notNull(),
  uncertainty: text().notNull(),
  sources: text({ mode: 'json' }).$type<string[]>().notNull(),
  model: text().notNull(),
  promptHash: text(),
  guessLow: real(),
  guessHigh: real(),
  ...review,
  ...timestamps,
});

export const modifiers = snakeCase.table('modifiers', {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  minPlayers: integer().notNull().default(2),
  ...review,
  ...timestamps,
});
