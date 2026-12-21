// Usage: pnpm verify-card <card number>
// Env (from .env): AI_API_KEY, AI_BASE_URL, AI_VERIFICATION_MODEL, DATABASE_FILE. The model must be able to search the web by itself.
// Verifies a draft card and records the verdict in its status and comment.

import { eq } from 'drizzle-orm';

import { openDatabase } from '../database/client.ts';
import { cards } from '../database/schema.ts';
import { verifyCard } from './verify.ts';

async function main() {
  const number = Number(process.argv[2]);

  if (!Number.isInteger(number)) {
    throw new Error('Usage: pnpm verify-card <card number>');
  }

  const database = openDatabase();
  const card = database.select().from(cards).where(eq(cards.number, number)).get();

  if (!card) {
    throw new Error(`No card number ${number}`);
  }

  await verifyCard(database, card);

  const verified = database.select().from(cards).where(eq(cards.id, card.id)).get();

  console.log(`Card ${number}: ${verified?.status}\n${verified?.comment}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
