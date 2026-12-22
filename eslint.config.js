import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-eslint';
import svelteConfig from './templates/svelte-trick/ui/svelte.config.js';

export default ts.config(
  includeIgnoreFile(fileURLToPath(new URL('.prettierignore', import.meta.url))),
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  prettier,
  ...svelte.configs.prettier,
  {
    // Node: build scripts, tests run by node --test, Vite configs.
    files: ['**/*.mjs', '**/*.cjs', '**/vite.config.ts', '**/svelte.config.js', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // Playwright page.evaluate() callbacks run in the browser.
    files: ['scripts/capture-screenshots.mjs', '**/tests/e2e/**'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Browser: trick GUIs.
    files: ['**/ui/**', '**/gui/**'],
    ignores: ['**/vite.config.ts', '**/svelte.config.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.svelte'],
        parser: ts.parser,
        svelteConfig,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
