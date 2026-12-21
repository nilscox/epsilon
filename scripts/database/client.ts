import { existsSync } from 'node:fs';

import { drizzle } from 'drizzle-orm/node-sqlite';

// node:sqlite creates a missing file: a wrong path would give an empty database instead of an error.
export function openDatabase() {
  const { DATABASE_FILE: file } = process.env;

  if (!file) {
    throw new Error('DATABASE_FILE must be set (see .env)');
  }

  if (!existsSync(file)) {
    throw new Error(`Database not found: ${file} (create it with drizzle-kit push)`);
  }

  return drizzle(file);
}
