// ESLint runs only the rules Oxlint does not have (PLAN.md §1):
// import boundaries (ADR 0006) and the React Compiler / hooks rules.
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const featureEntryPoints = ['index.ts', 'server.ts'];

export default tseslint.config(
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'storybook-static/**',
      'next-env.d.ts',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { boundaries, 'react-hooks': reactHooks },
    settings: {
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app', partialMatch: false },
        { type: 'feature', pattern: 'src/features/*', capture: ['name'], partialMatch: false },
        { type: 'shared', pattern: 'src/shared/*', capture: ['area'], partialMatch: false },
      ],
      'import/resolver': {
        typescript: { alwaysTryTypes: true, project: './tsconfig.json' },
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: {
                to: [
                  { element: { type: 'app' } },
                  { element: { type: 'shared' } },
                  ...featureEntryPoints.map((fileInternalPath) => ({
                    element: { type: 'feature', fileInternalPath },
                  })),
                ],
              },
              message:
                'app/ may import shared/ and only the index.ts or server.ts of a feature (no deep imports).',
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: [
                  { element: { type: 'shared' } },
                  {
                    element: {
                      type: 'feature',
                      captured: { name: '{{ from.element.captured.name }}' },
                    },
                  },
                ],
              },
              message:
                'A feature may import shared/ and its own files only. Compose features in app/ or move shared code to shared/.',
            },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { type: 'shared' } } },
              message: 'shared/ must not import from features/ or app/.',
            },
          ],
        },
      ],
    },
  },
);
