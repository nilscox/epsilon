import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { gameData } from './vite/game-data.ts';

// The root is the webapp folder: the env file and the build output stay at the repository root.
export default defineConfig({
  root: 'src/webapp',
  envDir: import.meta.dirname,
  build: { outDir: resolve(import.meta.dirname, 'dist'), emptyOutDir: true },
  plugins: [react(), tailwindcss(), gameData()],
});
