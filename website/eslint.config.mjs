// ESLint 9 flat config — one config for the whole workspace.
//
// There was no ESLint config in this repo at all, so every package's
// `lint:js` script had been failing with "couldn't find an eslint.config
// file". Two stale `eslint-disable react-hooks/exhaustive-deps` comments in
// the source show it did run once, under a legacy .eslintrc since deleted.
//
// Deliberately NOT type-aware (no `projectService`): the type-checked rule set
// needs a tsconfig per package and is several times slower, and `tsc --noEmit`
// already runs in its own right. This config is for the lint-only rules
// TypeScript does not cover — hook order, dependency arrays, dead code.
import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/storybook-static/**',
      '**/coverage/**',
      '**/src/generated/**',
      '**/node_modules/**',
      '**/*.config.{js,mjs,cjs,ts,mts}',
      '**/vitest.config.*',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'react-hooks': reactHooks,
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,

      // TypeScript resolves identifiers and unused bindings itself, with
      // better messages and no need to enumerate browser globals here.
      // `noUnusedLocals`/`noUnusedParameters` are already on in strict mode.
      'no-undef': 'off',
      'no-unused-vars': 'off',

      // Every empty block in this codebase is a `catch {}` around
      // localStorage, which throws in private browsing and on quota limits —
      // swallowing it is the intended behaviour, not an oversight. 23 of
      // them; this keeps the rule useful for genuinely empty if/else/loops.
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    // A logger's payload parameter is `Record<string, any>` by intent — it
    // accepts whatever a caller wants to serialise. Tightening it to
    // `Record<string, unknown>` would reject interface-typed objects, which
    // are not assignable without an index signature, so it would break
    // callers rather than find bugs. Scoped off here so the rule stays an
    // ERROR in application code, where a new `any` usually is a bug.
    files: ['lib/core/logging/src/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
];
