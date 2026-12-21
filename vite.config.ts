import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { gameData } from './scripts/vite-plugin-game-data.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), gameData()],
});
