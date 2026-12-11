// ESLint checks the code for mistakes and for the style rules in CLAUDE.md that a formatter can't fix.
// Run `npm run lint` to check, `npm run lint:fix` to fix what can be fixed by itself.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'node_modules/', 'public/'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // one variable per declaration: `let a = 1, b = 2` becomes two lines
      'one-var': ['error', 'never'],
      // an if/else/loop body that spans lines gets braces
      curly: ['error', 'multi-line', 'consistent'],
      'no-unused-vars': ['warn', { args: 'none' }],
    },
  },
  {
    // the test tools run in the browser console, where the engine's names are globals
    files: ['tools/**'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { 'no-undef': 'off', 'no-unused-vars': 'off' },
  },
];
