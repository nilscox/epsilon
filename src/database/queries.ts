import { asc, sql } from 'drizzle-orm';

import type { openDatabase } from './client.ts';
import { cards, modifiers } from './schema.ts';

type Database = ReturnType<typeof openDatabase>;

export const selectCards = (database: Database) => database.select().from(cards).orderBy(asc(cards.number));

// Rows imported together share their creation date: rowid keeps the insertion order.
export const selectModifiers = (database: Database) =>
  database
    .select()
    .from(modifiers)
    .orderBy(asc(modifiers.createdAt), sql`rowid`);
