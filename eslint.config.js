import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser
      }
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      'no-var': 'error',
      eqeqeq: ['error', 'always'],
      curly: 'error',
      'no-duplicate-imports': 'error',
      'no-shadow': ['error', { builtinGlobals: false }],
      'no-console': ['error', { allow: ['warn', 'error'] }]
    }
  },
  {
    files: ['__tests__/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.jest,
        ...globals.node
      }
    },
    rules: {
      // gameController.test.js reassigns properties on the `dom` namespace
      // import to mock DOM elements — not spec-legal ESM, but Babel/Jest
      // transpile it to a mutable object, so it works here in practice.
      'no-import-assign': 'off',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      'no-var': 'error',
      eqeqeq: ['error', 'always'],
      curly: 'error',
      'no-duplicate-imports': 'error',
      'no-shadow': ['error', { builtinGlobals: false }],
      'no-console': ['error', { allow: ['warn', 'error'] }]
    }
  },
  {
    files: ['jest.config.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.node
      }
    }
  },
  {
    ignores: ['coverage/**', 'node_modules/**']
  }
];
