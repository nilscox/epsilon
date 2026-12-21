import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { asc, sql } from 'drizzle-orm';
import { marked } from 'marked';
import { loadEnv, type Plugin } from 'vite';

import { openDatabase } from '../src/database/client.ts';
import { cards, modifiers } from '../src/database/schema.ts';
import type { GameCard, GameModifier } from '../src/webapp/game-data.ts';

// Exposes the game data (database and rules file) as the `virtual:game-data` module.
// DATABASE_FILE and RULES_FILE come from the environment or .env, relative to the working directory.
export function gameData(): Plugin {
  const id = 'virtual:game-data';
  const resolvedId = `\0${id}`;
  let databaseFile = '';
  let rulesFile = '';

  return {
    name: 'game-data',

    configResolved(config) {
      const { DATABASE_FILE, RULES_FILE } = loadEnv(config.mode, config.envDir, ['DATABASE_', 'RULES_']);

      if (!DATABASE_FILE || !RULES_FILE) {
        throw new Error('DATABASE_FILE and RULES_FILE must be set (see .env)');
      }

      databaseFile = resolve(DATABASE_FILE);
      rulesFile = resolve(RULES_FILE);
    },

    resolveId(source) {
      return source === id ? resolvedId : undefined;
    },

    load(source) {
      if (source === resolvedId) {
        return loadGameData(databaseFile, rulesFile);
      }
    },

    configureServer(server) {
      const files = [databaseFile, rulesFile];

      server.watcher.add(files);

      server.watcher.on('change', (file) => {
        if (!files.includes(file)) {
          return;
        }

        const module = server.moduleGraph.getModuleById(resolvedId);

        if (module) {
          server.moduleGraph.invalidateModule(module);
        }

        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

async function loadGameData(databaseFile: string, rulesFile: string) {
  const database = openDatabase(databaseFile);

  const cardRows = await database.select().from(cards).orderBy(asc(cards.number));
  const modifierRows = await database
    .select()
    .from(modifiers)
    .orderBy(asc(modifiers.createdAt), sql`rowid`);

  database.$client.close();

  const rules = readRules(rulesFile);

  return [
    `export const cards = ${JSON.stringify(cardRows.map(toGameCard))};`,
    `export const modifiers = ${JSON.stringify(modifierRows.map(toGameModifier))};`,
    `export const rules = ${JSON.stringify(rules)};`,
  ].join('\n');
}

function readRules(file: string): string {
  return marked.parse(readFileSync(file, 'utf8'), { async: false });
}

function toGameCard(card: typeof cards.$inferSelect): GameCard {
  return {
    id: card.id,
    number: card.number,
    question: card.question,
    value: card.value,
    unit: card.unit,
    hint: card.hint,
    bounds: { narrow: card.narrowBound, medium: card.mediumBound, wide: card.wideBound },
    anecdote: card.anecdote,
    uncertainty: card.uncertainty,
    sources: card.sources,
  };
}

function toGameModifier(modifier: typeof modifiers.$inferSelect): GameModifier {
  return { id: modifier.id, name: modifier.name, description: modifier.description, minPlayers: modifier.minPlayers };
}
