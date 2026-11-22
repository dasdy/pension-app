import js from '@eslint/js'
import globals from 'globals'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'playwright-report', 'test-results']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: {
          allowDefaultProject: ['playwright.config.ts'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/**/*.tsx', 'src/App.tsx'],
    ignores: ['src/lib/**'],
    ...jsxA11y.flatConfigs.strict,
    languageOptions: {
      ...jsxA11y.flatConfigs.strict.languageOptions,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
      // Ratchet beyond strict: off in recommended pending broader refactors.
      'jsx-a11y/anchor-ambiguous-text': 'error',
      'jsx-a11y/control-has-associated-label': [
        'error',
        {
          ignoreElements: ['audio', 'canvas', 'embed', 'input', 'textarea', 'tr', 'video'],
          ignoreRoles: [
            'grid',
            'listbox',
            'menu',
            'menubar',
            'radiogroup',
            'row',
            'tablist',
            'toolbar',
            'tree',
            'treegrid',
          ],
          includeRoles: ['alert', 'dialog'],
        },
      ],
      'jsx-a11y/no-aria-hidden-on-focusable': 'error',
      'jsx-a11y/prefer-tag-over-role': 'error',
    },
  },
  {
    // Digits follow the country locale (pension-app/CLAUDE.md, Localization → Numbers).
    // `.toFixed()` always prints a "." decimal, so visible numbers must go through
    // src/lib/format.ts (`fmt.decimal` / `fmt.pct` / `fmt.money`).
    files: ['src/components/**/*.{ts,tsx}', 'src/views/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='toFixed']",
          message:
            'Use fmt.decimal / fmt.pct (src/lib/format.ts) so digits follow the country locale.',
        },
      ],
    },
  },
  {
    // src/lib is the pure calculation/data layer and feeds the Monte Carlo Web
    // Worker (src/lib/mcWorker.ts). It must stay React-free: any React import
    // there drags the framework + Fast-Refresh runtime into the worker bundle
    // (the reason the old mcWorkerShim window-aliasing hack existed). Country
    // profile labels are catalog keys whose text is glossary-HTML ({{gl:term}}),
    // rendered by <GlossaryHtml> in components/ — not JSX. Keep it that way.
    //
    // Same for i18n: lib returns catalog keys / MsgDescriptors (src/lib/msg.ts)
    // and components resolve them with t(). Importing i18next here would bake the
    // language at import time and drag the runtime + catalogs into the worker.
    //
    // Tests are exempt: they run in Node (vitest), never in the worker bundle,
    // and a few lib tests legitimately import pure chart-option helpers that
    // happen to live under components/.
    files: ['src/lib/**/*.{ts,tsx}'],
    ignores: ['src/lib/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': 'off',
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react/*', 'react-dom/*'],
              message:
                'src/lib must stay React-free so the Monte Carlo worker never pulls in React. Render labels in components/views with <GlossaryHtml>/<GlossaryLink> instead.',
            },
            {
              group: [
                'i18next',
                'i18next/*',
                'react-i18next',
                'react-i18next/*',
                '**/i18n',
                '**/i18n/**',
              ],
              message:
                'src/lib must stay i18n-free (it feeds the MC worker and module-level strings cannot react to a language switch). Return catalog keys / MsgDescriptor (src/lib/msg.ts) and resolve them with t() in components.',
            },
            {
              group: ['**/components/**'],
              message:
                'src/lib must not import UI components (it feeds the React-free MC worker). Keep shared logic in lib; do the rendering in components/views.',
            },
          ],
        },
      ],
    },
  },
])
