/** Conventional Commits, lowercase subject, no period, ≤ 72 characters (CONTRIBUTING.md). */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'test',
        'docs',
        'chore',
        'refactor',
        'perf',
        'ci',
        'build',
        'style',
        'revert',
      ],
    ],
    'header-max-length': [2, 'always', 72],
    'subject-case': [2, 'always', 'lower-case'],
    'subject-full-stop': [2, 'never', '.'],
  },
};
