import { existsSync } from 'node:fs';

import { drizzle } from 'drizzle-orm/node-sqlite';

export type Database = ReturnType<typeof openDatabase>;

// node:sqlite creates a missing file: a wrong path would give an empty database instead of an error.
export function openDatabase(file = process.env.DATABASE_FILE) {
  if (!file) {
    throw new Error('DATABASE_FILE must be set (see .env)');
  }

  if (!existsSync(file)) {
    throw new Error(`Database not found: ${file} (create it with drizzle-kit push)`);
  }

  return drizzle(file);
}
