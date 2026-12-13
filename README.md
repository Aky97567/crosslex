# Crosslex: The Advanced Vocabulary Trainer

[![Tests](https://github.com/Aky97567/crosslex/actions/workflows/test.yml/badge.svg)](https://github.com/Aky97567/crosslex/actions/workflows/test.yml)
[![Deploy](https://github.com/Aky97567/crosslex/actions/workflows/publish.yml/badge.svg)](https://github.com/Aky97567/crosslex/actions/workflows/publish.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FAky97567%2Fcrosslex%2Fbadges%2Fcoverage.json)](https://github.com/Aky97567/crosslex/actions/workflows/test.yml)
[![Live](https://img.shields.io/badge/live-crosslex.app-0b7285)](https://crosslex.app)

German vocabulary for adults actually living in Germany — the words a
Bürgeramt appointment, a lease or a doctor's visit demands, not the ones a
textbook starts with. Crosslex serves CEFR-levelled A1–B2 vocabulary through
short sessions that choose each exercise from your own answer history, so
words you keep missing come back sooner and words you've mastered stop
taking up time.

**Live at [crosslex.app](https://crosslex.app)** · currently in alpha.

## Table of Contents

- [Project Overview](#project-overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Development](#development)
- [Available Scripts](#available-scripts)
- [Component Storybook](#component-storybook)
- [Tech Stack](#tech-stack)
- [Development Tools](#development-tools)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## Project Overview

Crosslex is a German vocabulary trainer aimed at adults who need the language
for daily life in Germany rather than for an exam. A session mixes word
introductions with four exercise types — multiple-choice meaning, fill-in-the-blank
in context, word definition, and typing the word from memory — and the
scheduler decides at each step whether to introduce a new word or review an
existing one, weighted by how accurately and how recently you answered it.

Content is levelled A1–B2 and tagged by theme (bureaucracy, health, work,
transport, finance) so a session can be narrowed to the vocabulary a
particular situation needs.

The code is a Yarn 4 workspace monorepo under `website/`, following
Feature-Sliced Design: a Vite + React PWA for the app, a NestJS + GraphQL +
Prisma API for accounts and progress, and Storybook for the component
library.

### Documentation

Deeper write-ups live alongside the code:

| Document | Covers |
|---|---|
| [`docs/session-loop.md`](docs/session-loop.md) | The scheduling algorithm, exercise types, and the localStorage contract behind a session |
| [`docs/word-content.md`](docs/word-content.md) | How word data is authored, the A2/B1 guidelines, and trennbar/reflexive verb rules |
| [`docs/alpha-announcement.md`](docs/alpha-announcement.md) | How a new build is cut and announced to alpha testers |
| [`website/backend/api/crosslex/DECISIONS.md`](website/backend/api/crosslex/DECISIONS.md) | Architecture decision records for the API |
| [`AGENTS.md`](AGENTS.md) | Repository conventions — layering rules, branch naming, the custom Tailwind scale |

## Project Structure

The project is organized into several workspaces:

- `backend/api/*`
- `backend/runtime/*`
- `common/crosslex/*`
- `config/*`
- `frontend/*`
- `lib/core/*`
- `lib/external/*`
- `lib/system/*`
- `mock/*`
- `sites/*`

## Prerequisites

- Node.js 20.11 or newer (the Vite config uses `import.meta.dirname`)
- Yarn (version 4.5.1)

## Setup

1. Clone the repository
2. Install dependencies:
   ```
   yarn install
   ```

## Development

To run the project in development mode, run one of the following from `website/`:

```
yarn dev:crosslex-react  # Main app (Vite React SPA)
```

## Available Scripts

All commands run from `website/`.

- `yarn dev:crosslex-react`: Run the main app (Vite React SPA) in development mode
- `yarn dev:storybook-react`: Start the React/Vite Storybook (port 6007)
- `yarn build:storybook-react`: Build the React/Vite Storybook
- `yarn format`: Format the workspace with Prettier (also sorts Tailwind classes)
- `yarn format:check`: Verify formatting — CI runs this and fails on drift
- `yarn lint:js`: Lint JS/TS with ESLint — CI runs this
- `yarn lint:tw`: Lint Tailwind classes against the project's own theme — CI runs this (deployed to GitHub Pages under `/storybook`)

## Component Storybook

The component library is published alongside the app, at
**[crosslex.app/storybook](https://crosslex.app/storybook/)** — 128 stories
covering the shared UI primitives, domain entities and widgets. It is rebuilt
and redeployed by `publish.yml` on every push to `main`.

Locally: `yarn dev:storybook-react` (port 6007).

## Tech Stack

- Vite 8 + React 18 (main app)
- NestJS 11 + GraphQL + Prisma 7 (API)
- TypeScript
- Tailwind CSS v4 (CSS-first)

## Development Tools

- ESLint
- Prettier
- Storybook
- Prisma

## Configuration

The project uses a custom TypeScript configuration. Key features include:

- Strict type checking
- Module resolution set to Node
- Path aliases for easier imports
- Support for ECMAScript features

## Deployment

(Add information about deployment when available)

## Contributing

(Add guidelines for contributing to the project)

## License

(Add chosen license information)
