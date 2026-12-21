import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { adminApi } from './vite/admin-api.ts';
import { gameData } from './vite/game-data.ts';

const outDir = resolve(import.meta.dirname, 'dist');

// The root is the app folder: the env file and the build output stay at the repository root.
// `vite --mode admin` serves the admin tool instead of the webapp.
export default defineConfig(({ command, mode }) => {
  if (mode !== 'admin') {
    return {
      root: 'src/webapp',
      envDir: import.meta.dirname,
      build: { outDir, emptyOutDir: true },
      plugins: [react(), tailwindcss(), gameData()],
    };
  }

  if (command === 'build') {
    throw new Error('The admin tool reads the whole database: it is never built nor deployed');
  }

  return {
    root: 'src/admin',
    envDir: import.meta.dirname,
    // Next to the webapp dev server.
    server: { port: 5174 },
    plugins: [react(), tailwindcss(), adminApi()],
  };
});
