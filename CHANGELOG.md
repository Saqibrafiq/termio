# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Next.js 16 app with strict TypeScript, Tailwind CSS 4 and the React Compiler.
- Lint (Oxlint and import-boundary rules), Prettier, git hooks that check commit messages, and unit and end-to-end test setup.
- CI on every pull request: type check, lint, unit tests, build, end-to-end tests with accessibility checks, commit checks, CodeQL and dependency review.
- Contributor docs, security policy, issue and pull request templates, and architecture decision records 0001, 0002 and 0006.
- Design tokens for light and dark themes (colours, type scale, radii, shadows, motion durations) with an automated contrast test.
- Instrument Serif and Manrope fonts.
- Design-system components: Button, Icon button, Badge, Avatar, Alert, Card and Skeleton, with Storybook stories for every state.
- Form components: Input, Select, Textarea with character counter, Checkbox, Switch, Segmented control and Tabs.
- Dialog, Sheet (side sheet on larger screens, swipeable bottom sheet on phones) and Toast components.
- Light and dark themes that follow the system or a remembered choice, with no flash on load, and a theme toggle.
- Skip link, a designed 404 page and error pages with a retry button and an error reference.

### Changed

- The design screenshots and agent instruction files are no longer published; conventions moved to CONTRIBUTING.md.

### Removed

- The 2021 Create React App version. It remains available at tag `v1-2021`.
