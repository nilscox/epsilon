import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { marked } from 'marked';
import { loadEnv, type Plugin } from 'vite';

import { readCards, readModifiers } from './read-data.ts';

// Exposes the (unversioned) game data as the `virtual:game-data` module.
// The rules file is given by the RULES_FILE variable (environment or .env), relative to the project root.
export function gameData(): Plugin {
  const id = 'virtual:game-data';
  const resolvedId = `\0${id}`;
  let cardsFile = '';
  let modifiersFile = '';
  let rulesFile = '';

  return {
    name: 'game-data',

    configResolved(config) {
      cardsFile = resolve(config.root, 'data/data.jsonl');
      modifiersFile = resolve(config.root, 'data/modifiers.jsonl');

      const { RULES_FILE } = loadEnv(config.mode, config.envDir, 'RULES_');

      if (!RULES_FILE) {
        throw new Error('RULES_FILE is not set (e.g. RULES_FILE=data/rules-v4.md pnpm build)');
      }

      rulesFile = resolve(config.root, RULES_FILE);
    },

    resolveId(source) {
      return source === id ? resolvedId : undefined;
    },

    load(source) {
      if (source === resolvedId) {
        return loadGameData(cardsFile, modifiersFile, rulesFile);
      }
    },

    configureServer(server) {
      const files = [cardsFile, modifiersFile, rulesFile];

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

function loadGameData(cardsFile: string, modifiersFile: string, rulesFile: string) {
  const cards = readCards(cardsFile);
  const modifiers = readModifiers(modifiersFile);
  const rules = readRules(rulesFile);

  return [
    `export const cards = ${JSON.stringify(cards)};`,
    `export const modifiers = ${JSON.stringify(modifiers)};`,
    `export const rules = ${JSON.stringify(rules)};`,
  ].join('\n');
}

function readRules(file: string): string {
  return marked.parse(readFileSync(file, 'utf8'), { async: false });
}
