import js from '@eslint/js';
import nextPlugin from '@next/eslint-plugin-next';
import globals from 'globals';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

const jsxA11yRules = (jsxA11y.flatConfigs?.recommended ?? jsxA11y.configs.recommended).rules;

export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.next/**', '**/coverage/**'],
  },

  js.configs.recommended,

  // Every file is a modern ES module.
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },

  // Front end applications (browser context, JSX).
  {
    files: ['apps/react-app/**/*.{js,jsx}', 'apps/next-app/**/*.{js,jsx}'],
    plugins: {
      'jsx-a11y': jsxA11y,
    },
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      ...jsxA11yRules,
      // Core ESLint does not see a variable used only as a JSX tag, so
      // components (capitalised names) are ignored, as in the Vite template.
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },

  // React (Vite) application specific rules.
  {
    files: ['apps/react-app/**/*.{js,jsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // Next.js application specific rules.
  {
    files: ['apps/next-app/**/*.{js,jsx}'],
    plugins: {
      '@next/next': nextPlugin,
    },
    settings: {
      next: {
        rootDir: 'apps/next-app',
      },
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
    },
  },
];
