import { resolve } from 'node:path';

import { loadEnv, type Plugin } from 'vite';

import { openDatabase } from '../src/database/client.ts';
import { selectCards, selectModifiers } from '../src/database/queries.ts';

// Serves the whole database, review fields included, to the admin tool: only for the dev server, never deployed.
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
      const routes = { '/api/cards': selectCards, '/api/modifiers': selectModifiers };

      for (const [path, select] of Object.entries(routes)) {
        server.middlewares.use(path, (_request, response) => {
          const database = openDatabase(databaseFile);

          void Promise.resolve(select(database))
            .then((rows) => {
              response.setHeader('Content-Type', 'application/json');
              response.end(JSON.stringify(rows));
            })
            .catch((error: unknown) => {
              response.statusCode = 500;
              response.end(String(error));
            })
            .finally(() => database.$client.close());
        });
      }
    },
  };
}
