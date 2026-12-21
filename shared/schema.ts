import { z } from 'zod';

export const DOMAINS = ['earth_space', 'life', 'society', 'culture', 'tech', 'sport', 'everyday'] as const;
export const KINDS = ['length', 'area', 'volume', 'mass', 'duration', 'speed', 'temperature', 'count', 'money', 'date'] as const;
export const FAMILIARITIES = ['familiar', 'vague', 'unfamiliar'] as const;
export const STATUSES = ['draft', 'reviewed', 'playtested', 'rejected'] as const;

const id = z.string().regex(/^[a-z0-9]{8}$/);

export const cardSchema = z.object({
  id,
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

export const modifierSchema = z.object({
  id,
  name: z.string(),
  description: z.string(),
});

export type Card = z.infer<typeof cardSchema>;
export type Modifier = z.infer<typeof modifierSchema>;
