// Usage: pnpm generate-question "<question text>"
// Env (from .env): AI_API_KEY, AI_BASE_URL, AI_MODEL, DATABASE_FILE. The model must be able to search the web by itself.
// Inserts the card in the database as a draft.

import { createHash } from 'node:crypto';

import { max } from 'drizzle-orm';
import { customAlphabet } from 'nanoid';
import { z } from 'zod';

import { openDatabase } from '../database/client.ts';
import { cards, DOMAINS, FAMILIARITIES, KINDS } from '../database/schema.ts';

const generatedSchema = z.object({
  question: z
    .string()
    .describe(
      'Question asked to the players, in French. It must be as simple and clear as possible, unambiguous, with a single numeric answer (specify species, scope and date when needed). Never mention the unit of the answer: it is shown to the players next to the question and is given separately in "unit".',
    ),
  value: z.number().describe('The real value, in the given unit.'),
  unit: z.string().describe('Unit of the value, in French, short symbol when one exists (km, m, cm, kg, °C...).'),
  domain: z
    .enum(DOMAINS)
    .describe(
      'Subject of the question: earth_space (geography, geology, astronomy, physics), life (animals, plants, human body), society (history, countries, cities, economy, institutions), culture (books, films, music, art, games), tech (computing, inventions), sport, everyday (food, household objects, daily life). A record belongs to the domain of its subject.',
    ),
  kind: z
    .enum(KINDS)
    .describe(
      'Physical or numeric nature of the quantity asked (count for any number of items, including rates like beats per minute).',
    ),
  familiarity: z
    .enum(FAMILIARITIES)
    .describe(
      'Share of French-speaking adults who have a useful reference for this quantity without having studied the subject: familiar (most do), vague (some have a rough idea of the order of magnitude), unfamiliar (almost nobody does).',
    ),
  hint: z
    .string()
    .describe(
      'In French. A single hint that helps players refine an estimate or build confidence, without giving the answer. Prefer a reference point: a floor or a ceiling, a comparison with something familiar, or an order of magnitude. It must not contain the value, a rounded version of it, or a calculation that leads to it. Test: after reading it, a player with no prior knowledge must still be able to miss the narrow bound. It must not repeat the question, nor be so vague that it helps nothing.',
    ),
  // The model reasons about the players' ignorance right before choosing the bounds; the range is kept as provenance.
  guessRange: z
    .object({ low: z.number(), high: z.number() })
    .describe(
      "Reasoning step, not shown to players. Range, in the same unit as the value, that would contain about 90% of the estimates of players with no particular knowledge of the subject. It reflects the players' ignorance, not the measurement precision of the real value (a precisely known value can still be wildly misjudged).",
    ),
  bounds: z
    .object({
      narrow: z.number(),
      medium: z.number(),
      wide: z.number(),
    })
    .refine(({ narrow, medium, wide }) => 0 < narrow && narrow < medium && medium < wide, '0 < narrow < medium < wide')
    .describe(
      'Absolute half-widths of the three tiers, in the same unit as the value, with narrow < medium < wide. A player succeeds if |estimate - value| <= bound. Derive them from guessRange, not from the measurement precision of the value or from its size (bounds proportional to the value would give it away): wide should cover most of guessRange around the value (capped as below), narrow is a tight, hard-but-reachable fraction of it. Narrow: hard but reachable. Medium: closer to narrow than to wide. Wide: very wide, a player should rarely fall outside it, and it should stay below about 70% of the value. Guideline ratios narrow:medium:wide go from about 1:2:5 (order of magnitude well known) to about 1:3:8 (more uncertain); this is a loose guideline, not a rule. Prefer round numbers (1, 2, 5, 10...).',
    ),
  anecdote: z.string().describe('In French. A short, interesting fact related to the value.'),
  uncertainty: z
    .string()
    .describe('In French. Reliability of the value (well documented, estimated, known margin of error, diverging sources...).'),
  sources: z.array(z.string()).describe('URLs of the pages consulted that give the value. Never make up a URL.'),
});

const SYSTEM_PROMPT = `You prepare a card for an estimation board game. Players guess an objective numeric value.
Use web search to find the real value in reliable sources: never answer from memory. The hint is a reference point, never the value itself or a way to compute it. If sources disagree, pick the most reliable one and say so in "uncertainty".
Write every text in French, as declarative sentences that never address the player (no imperative, no "vous").
Here is an example of a well-formed card, only to show the expected style and level of detail: never reuse its content.
{"question": "Quelle est la profondeur de la fosse des Mariannes ?", "value": 10935, "unit": "m", "domain": "earth_space", "kind": "length", "familiarity": "vague", "hint": "Le mont Everest tiendrait entièrement dans cette fosse.", "bounds": {"narrow": 500, "medium": 1000, "wide": 2500}, "anecdote": "En 1960, le bathyscaphe Trieste a atteint le fond de la fosse avec deux hommes à son bord.", "uncertainty": "Les mesures varient selon les expéditions (environ 10 900 à 11 000 m) ; 10 935 m est la valeur la plus souvent citée.", "sources": ["https://www.britannica.com/place/Mariana-Trench"]}
From the text provided, answer only with the JSON object described by the response schema.`;

const createId = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 8);

const responseSchema = z.toJSONSchema(generatedSchema, { target: 'draft-7' });

// Identifies the instructions given to the model: cards with a different hash come from another version of the prompt.
const promptHash = createHash('sha256')
  .update(SYSTEM_PROMPT + JSON.stringify(responseSchema))
  .digest('hex')
  .slice(0, 12);

async function main() {
  const text = process.argv.slice(2).join(' ').trim();
  const { AI_API_KEY: apiKey, AI_BASE_URL: baseUrl, AI_MODEL: model } = process.env;

  if (!text) {
    throw new Error('Usage: pnpm generate-question "<question text>"');
  }

  if (!apiKey || !baseUrl || !model) {
    throw new Error('AI_API_KEY, AI_BASE_URL and AI_MODEL must be set (see .env)');
  }

  const database = openDatabase();

  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'card',
          strict: true,
          schema: responseSchema,
        },
      },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: text },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as { choices: { message: { content: string } }[] };
  const content = data.choices[0]?.message.content;

  if (content === undefined) {
    throw new Error('The API returned no choice');
  }

  const generated = generatedSchema.parse(JSON.parse(content));

  const { guessRange, bounds, ...rest } = generated;

  const last = database
    .select({ number: max(cards.number) })
    .from(cards)
    .get();

  const card = {
    ...rest,
    id: createId(),
    number: (last?.number ?? 0) + 1,
    narrowBound: bounds.narrow,
    mediumBound: bounds.medium,
    wideBound: bounds.wide,
    model,
    promptHash,
    guessLow: guessRange.low,
    guessHigh: guessRange.high,
  };

  await database.insert(cards).values(card);

  console.log(`Card ${card.number} (${card.id}) added as a draft: ${card.question}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
