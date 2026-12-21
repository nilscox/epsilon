import { defineConfig } from 'oxlint';
import eslint from 'oxlint-config-presets/@eslint/recommended.json' with { type: 'json' };
import tsStrict from 'oxlint-config-presets/@typescript-eslint/strict-type-checked.json' with { type: 'json' };

export default defineConfig({
  plugins: ['eslint', 'typescript', 'oxc', 'react'],
  extends: [eslint, tsStrict],

  options: {
    reportUnusedDisableDirectives: 'error',
    typeAware: true,
  },

  rules: {
    curly: 'error',
    'react/rules-of-hooks': 'error',
    'react/only-export-components': ['warn', { allowConstantExport: true }],
    // Numbers in template literals are fine
    'typescript/restrict-template-expressions': ['error', { allowNumber: true }],
    // `onClick={() => setOpen(true)}` is the usual shape of an event handler
    'typescript/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
  },
});
