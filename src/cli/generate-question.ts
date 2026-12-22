// Usage: pnpm generate-question [--no-verify] "<question text>"
// Env (from .env): AI_API_KEY, AI_BASE_URL, AI_GENERATION_MODEL, AI_VERIFICATION_MODEL, DATABASE_FILE.
// The models must be able to search the web by themselves.
// Inserts the card in the database as a draft, then verifies it (see verify.ts) unless --no-verify is given.

import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';

import { max } from 'drizzle-orm';
import { customAlphabet } from 'nanoid';
import { z } from 'zod';

import { openDatabase } from '../database/client.ts';
import { cards, DOMAINS, FAMILIARITIES, KINDS } from '../database/schema.ts';
import { askJson } from './ai.ts';
import { verifyCard } from './verify.ts';

const generatedSchema = z.object({
  question: z
    .string()
    .describe(
      'Question asked to the players, in French. It must be as simple and clear as possible, unambiguous, with a single numeric answer (specify species, scope and date when needed). For a year before the Common Era, the answer is a negative number (-44 means 44 BC). Never mention the unit of the answer: it is shown to the players next to the question and is given separately in "unit".',
    ),
  evidence: z
    .string()
    .describe(
      'Complete sentence, copied word for word from one of the pages you consulted (listed in "sources" below), that states the value. A bare figure is not a quote. Never paraphrase and never make up a quote: a second model compares it with the page.',
    ),
  value: z.number().describe('The real value, in the given unit, as stated by the quote.'),
  unit: z
    .string()
    .describe(
      'Unit of the value, in French, short symbol when one exists (km, m, cm, kg, °C...). Choose the unit, and the scale (million, milliard...), so that the value stays a readable number, without more than about six digits: 8,2 milliards rather than 8 200 000 000 habitants. For a date, leave it empty: the answer is a year.',
    ),
  domain: z
    .enum(DOMAINS)
    .describe(
      'Subject of the question: earth_space (geography, geology, astronomy, physics), life (animals, plants, human body), society (countries, cities, economy, institutions), history (events, dates, eras, historical figures), culture (books, films, music, art, games), tech (computing, inventions), sport, everyday (food, household objects, daily life). A record belongs to the domain of its subject.',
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
  reasoning: z
    .string()
    .describe(
      'In English, two or three sentences, not shown to players. What makes this quantity easy or hard to estimate, and why the hint and the bounds below are what they are.',
    ),
  hint: z
    .string()
    .describe(
      'In French. A single hint that helps players refine an estimate or build confidence, without giving the answer. Prefer a reference point: a floor or a ceiling, a comparison with something familiar, or an order of magnitude. It must not contain the value, a rounded version of it, or a calculation that leads to it: no figure within 10% of the value, even for another date or another object. Test: after reading it, a player with no prior knowledge must still be able to miss the narrow bound. It must not repeat the question, nor be so vague that it helps nothing.',
    ),
  // The model reasons about the players' ignorance right before choosing the bounds; the range is kept as provenance.
  guessRange: z
    .object({ low: z.number(), high: z.number() })
    .refine(({ low, high }) => low < high, 'low < high')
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
      'Absolute half-widths of the three tiers, in the same unit as the value, with narrow < medium < wide. A player succeeds if |estimate - value| <= bound. Derive them from guessRange, not from the measurement precision of the value or from its size (bounds proportional to the value would give it away): wide should cover most of guessRange around the value (capped as below), narrow is a tight, hard-but-reachable fraction of it. Narrow: hard but reachable. Medium: closer to narrow than to wide. Wide: very wide, a player should rarely fall outside it, and it should stay below about 70% of the value (for a date, ignore this cap and the size of the year: calibrate the bounds on the time elapsed since the event, not on the year itself). Guideline ratios narrow:medium:wide go from about 1:2:5 (order of magnitude well known) to about 1:3:8 (more uncertain); this is a loose guideline, not a rule. Prefer round numbers (1, 2, 5, 10...).',
    ),
  anecdote: z.string().describe('In French. A short, interesting fact related to the value.'),
  uncertainty: z
    .string()
    .describe('In French. Reliability of the value (well documented, estimated, known margin of error, diverging sources...).'),
  sources: z
    .array(z.string())
    // A refinement, not minItems: strict json_schema does not accept every keyword.
    .refine((sources) => sources.length > 0, 'at least one source')
    .describe('URLs of the pages consulted that give the value. Never make up a URL.'),
});

const SYSTEM_PROMPT = `You prepare a card for an estimation board game. Players guess an objective numeric value.
Use web search to find the real value in reliable sources: never answer from memory. The hint is a reference point, never the value itself or a way to compute it. If sources disagree, pick the most reliable one and say so in "uncertainty".
Write every text in French, as declarative sentences that never address the player (no imperative, no "vous").
Here is an example of a well-formed card, only to show the expected style and level of detail: never reuse its content.
{"question": "Quelle est la profondeur de la fosse des Mariannes ?", "value": 10935, "unit": "m", "domain": "earth_space", "kind": "length", "familiarity": "vague", "hint": "Le mont Everest tiendrait entièrement dans cette fosse.", "bounds": {"narrow": 500, "medium": 1000, "wide": 2500}, "anecdote": "En 1960, le bathyscaphe Trieste a atteint le fond de la fosse avec deux hommes à son bord.", "uncertainty": "Les mesures varient selon les expéditions (environ 10 900 à 11 000 m) ; 10 935 m est la valeur la plus souvent citée.", "sources": ["https://www.britannica.com/place/Mariana-Trench"]}
From the text provided, answer only with the JSON object described by the response schema.`;

const USAGE = 'Usage: pnpm generate-question [--no-verify] "<question text>"';

const createId = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 8);

const responseSchema = z.toJSONSchema(generatedSchema, { target: 'draft-7' });

// Identifies the instructions given to the model: cards with a different hash come from another version of the prompt.
const promptHash = createHash('sha256')
  .update(SYSTEM_PROMPT + JSON.stringify(responseSchema))
  .digest('hex')
  .slice(0, 12);

async function main() {
  const { values, positionals } = parseArgs({ options: { 'no-verify': { type: 'boolean' } }, allowPositionals: true });
  const text = positionals.join(' ').trim();
  const model = process.env.AI_GENERATION_MODEL;

  if (!text) {
    throw new Error(USAGE);
  }

  if (!model) {
    throw new Error('AI_GENERATION_MODEL must be set (see .env)');
  }

  const database = openDatabase();

  const generated = await askJson({
    model,
    system: SYSTEM_PROMPT,
    user: text,
    name: 'card',
    schema: generatedSchema,
  });

  const { guessRange, bounds, ...rest } = generated;

  const last = database
    .select({ number: max(cards.number) })
    .from(cards)
    .get();

  const card = {
    ...rest,
    question: typographicApostrophes(rest.question),
    unit: typographicApostrophes(rest.unit),
    hint: typographicApostrophes(rest.hint),
    anecdote: typographicApostrophes(rest.anecdote),
    uncertainty: typographicApostrophes(rest.uncertainty),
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

  const inserted = database.insert(cards).values(card).returning().get();

  console.log(`Card ${card.number} (${card.id}) added as a draft: ${card.question}`);

  if (values['no-verify']) {
    return;
  }

  // After the insertion: a failing verification must not lose the card.
  try {
    await verifyCard(database, inserted);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    throw new Error(
      `Card ${card.number} was added but its verification failed: ${reason}\nRun: pnpm verify-card ${card.number}`,
      { cause: error },
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

// The models write straight apostrophes whatever the prompt says: the game text uses the typographic one.
function typographicApostrophes(text: string) {
  return text.replaceAll("'", '’');
}
