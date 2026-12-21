// Usage: pnpm generate-question "<question text>" >> data/data.jsonl
// Env (from .env): AI_API_KEY, AI_BASE_URL, AI_MODEL. The model must be able to search the web by itself.

import { customAlphabet } from 'nanoid';
import { z } from 'zod';

import { cardSchema } from '../shared/schema.ts';

// The model reasons about the players' ignorance (guessRange) right before choosing the bounds, then it is dropped.
const guessRange = z
  .object({ low: z.number(), high: z.number() })
  .describe(
    "Reasoning step, not shown to players. Range, in the same unit as the value, that would contain about 90% of the estimates of players with no particular knowledge of the subject. It reflects the players' ignorance, not the measurement precision of the real value (a precisely known value can still be wildly misjudged).",
  );

const { id: _id, bounds, anecdote, uncertainty, sources, ...head } = cardSchema.shape;
const generatedSchema = z.object({ ...head, guessRange, bounds, anecdote, uncertainty, sources });

const createId = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 8);

const SYSTEM_PROMPT = `You prepare a card for an estimation board game. Players guess an objective numeric value.
Use web search to find the real value in reliable sources: never answer from memory. The hint is a reference point, never the value itself or a way to compute it. If sources disagree, pick the most reliable one and say so in "uncertainty".
Write every text in French, as declarative sentences that never address the player (no imperative, no "vous").
Here is an example of a well-formed card, only to show the expected style and level of detail: never reuse its content.
{"question": "Quelle est la profondeur de la fosse des Mariannes ?", "value": 10935, "unit": "m", "domain": "earth_space", "kind": "length", "familiarity": "vague", "hint": "Le mont Everest tiendrait entièrement dans cette fosse.", "bounds": {"narrow": 500, "medium": 1000, "wide": 2500}, "anecdote": "En 1960, le bathyscaphe Trieste a atteint le fond de la fosse avec deux hommes à son bord.", "uncertainty": "Les mesures varient selon les expéditions (environ 10 900 à 11 000 m) ; 10 935 m est la valeur la plus souvent citée.", "sources": ["https://www.britannica.com/place/Mariana-Trench"]}
From the text provided, answer only with the JSON object described by the response schema.`;

async function main() {
  const text = process.argv.slice(2).join(' ').trim();
  const { AI_API_KEY: apiKey, AI_BASE_URL: baseUrl, AI_MODEL: model } = process.env;

  if (!text) {
    throw new Error('Usage: pnpm generate-question "<question text>"');
  }

  if (!apiKey || !baseUrl || !model) {
    throw new Error('AI_API_KEY, AI_BASE_URL and AI_MODEL must be set (see .env)');
  }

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
          schema: z.toJSONSchema(generatedSchema, { target: 'draft-7' }),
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

  const { guessRange: _guessRange, ...rest } = generated;

  console.log(JSON.stringify({ id: createId(), ...rest }));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
