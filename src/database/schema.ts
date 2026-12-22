import { integer, real, snakeCase, text } from 'drizzle-orm/sqlite-core';

export const DOMAINS = ['earth_space', 'life', 'society', 'history', 'culture', 'tech', 'sport', 'everyday'] as const;
export const KINDS = ['length', 'area_volume', 'mass', 'duration', 'speed', 'temperature', 'count', 'money', 'date'] as const;
export const FAMILIARITIES = ['familiar', 'vague', 'unfamiliar'] as const;
export const STATUSES = ['draft', 'reviewed', 'playtested', 'rejected'] as const;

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
  // Provenance of the value, kept for the review: a quote of the source, and the model's own justification.
  evidence: text().notNull(),
  reasoning: text().notNull(),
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
  promptHash: text().notNull(),
  guessLow: real().notNull(),
  guessHigh: real().notNull(),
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
