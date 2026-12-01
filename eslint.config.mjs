import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';
import { oxogConfig } from './eslint.base.mjs';

export default [
  ...oxogConfig({ browser: true }),
  {
    // The base's JS entry spreads disableTypeChecked but then replaces its
    // languageOptions, so plain JS files (tests/package smoke tests) would still
    // be parsed with the TS project. Turn type information off for them here.
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { parserOptions: tseslint.configs.disableTypeChecked.languageOptions.parserOptions },
  },
  {
    // CommonJS files load modules with require() by definition
    files: ['**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // The classic hooks rules (rules-of-hooks, exhaustive-deps) for the React adapter
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
];
