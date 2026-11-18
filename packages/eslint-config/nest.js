import globals from 'globals';

import base from './base.js';

/**
 * NestJS preset: Node globals, decorator-friendly rules.
 * @type {import('eslint').Linter.Config[]}
 */
export default [
  ...base,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      // NestJS DI relies on runtime class references from constructor parameter types
      // (emitDecoratorMetadata); `import type` would erase them.
      '@typescript-eslint/consistent-type-imports': 'off',
      // Empty classes are idiomatic for Nest modules (`@Module({...}) export class XModule {}`).
      '@typescript-eslint/no-extraneous-class': 'off',
      // Bootstrap/CLI scripts (main.ts, seed) legitimately log.
      'no-console': 'off',
    },
  },
];
