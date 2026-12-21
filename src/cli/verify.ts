import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';

import type { Database } from '../database/client.ts';
import { cards } from '../database/schema.ts';
import { askJson } from './ai.ts';

type Card = typeof cards.$inferSelect;

const SOURCE_TIMEOUT_MS = 10_000;
// Relative gap between the value of the card and the one the verifier found, beyond which a human must look.
const VALUE_TOLERANCE = 0.05;
const UNVERIFIABLE_STATUSES = new Set([401, 403, 429]);

const verdictSchema = z.object({
  verdict: z
    .enum(['ok', 'doubtful', 'wrong'])
    .describe(
      'ok: the value, the hint and the anecdote are confirmed by reliable sources. doubtful: something cannot be confirmed, or sources disagree. wrong: the value, the hint or the anecdote is false.',
    ),
  foundValue: z.number().describe('The value you found in your own sources, in the unit of the card.'),
  explanation: z
    .string()
    .describe(
      'In French, short. What you checked and what you found; for the value, the hint and the anecdote, say which one is confirmed, doubtful or wrong, with the source.',
    ),
});

const SYSTEM_PROMPT = `You check the facts of a card for an estimation board game. Players guess an objective numeric value.
Use web search to find the real value in reliable sources, independently: never answer from memory and do not trust the sources listed on the card.
Check the value (the card quotes the passage that states it: make sure the source really says so), then the hint (every claim it makes: a floor, a ceiling, a comparison must be true) and the anecdote.
Be strict: when you cannot confirm a claim, the verdict is "doubtful", not "ok".
From the card provided, answer only with the JSON object described by the response schema.`;

// Checks a draft card and records the result on it: the status becomes "reviewed" when everything holds,
// otherwise it stays "draft". The comment is replaced by the report. Never rejects a card: that is a human call.
export async function verifyCard(database: Database, card: Card): Promise<void> {
  const model = process.env.AI_VERIFICATION_MODEL;

  if (!model) {
    throw new Error('AI_VERIFICATION_MODEL must be set (see .env)');
  }

  if (card.status !== 'draft') {
    throw new Error(`Card ${card.number} is ${card.status}: only drafts are verified`);
  }

  const problems = [...checkBounds(card), ...checkDuplicate(database, card), ...(await checkSources(card))];

  const { verdict, foundValue, explanation } = await askJson({
    model,
    system: SYSTEM_PROMPT,
    user: JSON.stringify({
      question: card.question,
      evidence: card.evidence,
      value: card.value,
      unit: card.unit,
      hint: card.hint,
      anecdote: card.anecdote,
      uncertainty: card.uncertainty,
    }),
    name: 'verdict',
    schema: verdictSchema,
  });

  if (Math.abs(foundValue - card.value) > VALUE_TOLERANCE * Math.abs(card.value)) {
    problems.push(`valeur trouvée ${foundValue} ${card.unit}, écart de plus de ${VALUE_TOLERANCE * 100} % avec la carte.`);
  }

  const lines = [
    `Vérification (${model}) : ${verdict}, valeur trouvée ${foundValue} ${card.unit}.`,
    explanation,
    ...problems.map((problem) => `Contrôle : ${problem}`),
  ];

  // The search takes a while: the card must still be a draft, or a review made meanwhile would be overwritten.
  const updated = await database
    .update(cards)
    .set({ status: verdict === 'ok' && problems.length === 0 ? 'reviewed' : 'draft', comment: lines.join('\n') })
    .where(and(eq(cards.id, card.id), eq(cards.status, 'draft')))
    .returning({ id: cards.id });

  if (updated.length === 0) {
    throw new Error(`Card ${card.number} is no longer a draft: the verdict was not recorded`);
  }
}

function checkBounds(card: Card): string[] {
  const { narrowBound, mediumBound, wideBound } = card;

  return 0 < narrowBound && narrowBound < mediumBound && mediumBound < wideBound
    ? []
    : ['les bornes ne sont pas strictement croissantes et positives.'];
}

function checkDuplicate(database: Database, card: Card): string[] {
  const normalize = (question: string) => question.toLowerCase().replace(/\s+/g, ' ').trim();

  const duplicate = database
    .select({ number: cards.number, question: cards.question })
    .from(cards)
    .where(ne(cards.id, card.id))
    .all()
    .find((other) => normalize(other.question) === normalize(card.question));

  return duplicate ? [`même question que la carte ${duplicate.number}.`] : [];
}

async function checkSources(card: Card): Promise<string[]> {
  if (card.sources.length === 0) {
    return ['aucune source.'];
  }

  const results = await Promise.all(
    card.sources.map(async (source) => {
      try {
        const response = await fetch(source, { signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS) });

        // Many sites refuse robots with these codes: the page may well exist, it cannot be told from here.
        return response.ok || UNVERIFIABLE_STATUSES.has(response.status)
          ? undefined
          : `source ${source} : HTTP ${response.status}.`;
      } catch (error) {
        return `source ${source} : ${error instanceof Error ? error.message : String(error)}.`;
      }
    }),
  );

  return results.filter((result) => result !== undefined);
}
