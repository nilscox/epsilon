import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { text } from 'node:stream/consumers';

import { eq } from 'drizzle-orm';
import { createUpdateSchema } from 'drizzle-orm/zod';
import { loadEnv, type Plugin } from 'vite';
import { z } from 'zod';

import { openDatabase, type Database } from '../src/database/client.ts';
import { selectCards, selectModifiers } from '../src/database/queries.ts';
import { cards, modifiers } from '../src/database/schema.ts';

// The identifiers and the provenance of a card are not editable: they say where the row comes from.
const cardUpdate = createUpdateSchema(cards, { sources: z.array(z.string()).optional() })
  .omit({
    id: true,
    number: true,
    evidence: true,
    reasoning: true,
    model: true,
    promptHash: true,
    guessLow: true,
    guessHigh: true,
    createdAt: true,
    updatedAt: true,
  })
  .strict();

const modifierUpdate = createUpdateSchema(modifiers).omit({ id: true, createdAt: true, updatedAt: true }).strict();

// Serves the whole database, review fields included, to the admin tool: only for the dev server, never deployed.
// GET /api/<table> lists the rows, PATCH /api/<table>/<id> updates some fields of one row and returns it.
export function adminApi(): Plugin {
  let databaseFile = '';

  return {
    name: 'admin-api',
    apply: 'serve',

    configResolved(config) {
      const { DATABASE_FILE } = loadEnv(config.mode, config.envDir, ['DATABASE_']);

      if (!DATABASE_FILE) {
        throw new Error('DATABASE_FILE must be set (see .env)');
      }

      databaseFile = resolve(DATABASE_FILE);
    },

    configureServer(server) {
      server.middlewares.use('/api/cards', (request, response) => {
        respond(databaseFile, response, async (database) => {
          const id = rowId(request);

          if (request.method === 'GET' && !id) {
            return selectCards(database);
          }

          if (request.method === 'PATCH' && id) {
            const fields = cardUpdate.parse(JSON.parse(await text(request)));

            return found(id, await database.update(cards).set(fields).where(eq(cards.id, id)).returning());
          }

          throw new Error(`Unsupported request: ${request.method} ${request.url}`);
        });
      });

      server.middlewares.use('/api/modifiers', (request, response) => {
        respond(databaseFile, response, async (database) => {
          const id = rowId(request);

          if (request.method === 'GET' && !id) {
            return selectModifiers(database);
          }

          if (request.method === 'PATCH' && id) {
            const fields = modifierUpdate.parse(JSON.parse(await text(request)));

            return found(id, await database.update(modifiers).set(fields).where(eq(modifiers.id, id)).returning());
          }

          throw new Error(`Unsupported request: ${request.method} ${request.url}`);
        });
      });
    },
  };
}

// Opens the database for one request and sends the handler's result as JSON, or its error as a 500.
function respond(databaseFile: string, response: ServerResponse, handler: (database: Database) => Promise<unknown>) {
  const database = openDatabase(databaseFile);

  handler(database)
    .then((body) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(body));
    })
    .catch((error: unknown) => {
      response.statusCode = 500;
      response.end(String(error));
    })
    .finally(() => database.$client.close());
}

// The middleware is mounted on /api/<table>: the url is what follows, "/" for the list or "/<id>".
const rowId = (request: IncomingMessage) => request.url?.replace(/^\//, '').replace(/\?.*$/, '');

function found<Row>(id: string, [row]: Row[]): Row {
  if (!row) {
    throw new Error(`No row with id ${id}`);
  }

  return row;
}
