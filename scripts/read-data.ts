import { readFileSync } from 'node:fs';

import type { z } from 'zod';

import { cardSchema, modifierSchema } from '../shared/schema.ts';

export const readCards = (file: string) => readJsonl(file, cardSchema);
export const readModifiers = (file: string) => readJsonl(file, modifierSchema);

function readJsonl<T>(file: string, schema: z.ZodType<T>): T[] {
  let content: string;

  try {
    content = readFileSync(file, 'utf8');
  } catch {
    throw new Error(`Game data file not found: ${file}`);
  }

  return content
    .split('\n')
    .flatMap((line, index) => (line.trim() ? [{ line, number: index + 1 }] : []))
    .map(({ line, number }) => {
      try {
        return schema.parse(JSON.parse(line));
      } catch (error) {
        throw new Error(`${file}:${number}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
      }
    });
}
