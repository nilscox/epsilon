import { defineConfig } from 'oxfmt';

export default defineConfig({
  printWidth: 130,
  singleQuote: true,
  sortImports: true,
  sortTailwindcss: { stylesheet: './src/webapp/styles.css' },
});
