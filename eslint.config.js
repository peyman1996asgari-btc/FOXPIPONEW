import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import layerBoundaries from './eslint-rules/layer-boundaries.js';

export default tseslint.config(
  { ignores: ['dist', 'dist-captcha', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'dangerouslySetInnerHTML is forbidden.',
        },
      ],
    },
  },
  {
    // Module and layer boundaries (architecture 5 and 17.2). A deliberately wrong file must fail lint (see boundaries.test.ts).
    files: ['src/**/*.{ts,tsx}'],
    plugins: { foxpipo: { rules: { 'layer-boundaries': layerBoundaries } } },
    rules: { 'foxpipo/layer-boundaries': 'error' },
  },
);
