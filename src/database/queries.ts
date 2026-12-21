import { asc, inArray, sql } from 'drizzle-orm';

import type { Database } from './client.ts';
import { cards, modifiers } from './schema.ts';

// What the players get (webapp, printed cards): drafts wait for their review, rejected rows are out.
const PUBLISHED_STATUSES = ['reviewed', 'playtested'] as const;

export const selectCards = (database: Database) => database.select().from(cards).orderBy(asc(cards.number));

export const selectPublishedCards = (database: Database) =>
  database.select().from(cards).where(inArray(cards.status, PUBLISHED_STATUSES)).orderBy(asc(cards.number));

// Rows imported together share their creation date: rowid keeps the insertion order.
export const selectModifiers = (database: Database) =>
  database
    .select()
    .from(modifiers)
    .orderBy(asc(modifiers.createdAt), sql`rowid`);

export const selectPublishedModifiers = (database: Database) =>
  database
    .select()
    .from(modifiers)
    .where(inArray(modifiers.status, PUBLISHED_STATUSES))
    .orderBy(asc(modifiers.createdAt), sql`rowid`);
