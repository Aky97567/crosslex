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

- Node.js (version compatible with Next.js 14)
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
yarn dev:crosslex-next   # Next.js app (legacy)
```

## Available Scripts

All commands run from `website/`.

- `yarn dev:crosslex-react`: Run the main app (Vite React SPA) in development mode
- `yarn dev:crosslex-next`: Run the Next.js app (legacy) in development mode
- `yarn dev:storybook-next`: Start the Next.js Storybook (port 6006)
- `yarn dev:storybook-react`: Start the React/Vite Storybook (port 6007)
- `yarn build:storybook-next`: Build the Next.js Storybook (deployed to GitHub Pages)
- `yarn build:storybook-react`: Build the React/Vite Storybook

## Component Storybook

You can view the current state of the components in our Storybook, which is statically deployed on GitHub Pages:

[Crosslex Storybook](https://aky97567.github.io/crosslex/)

This Storybook provides a live demonstration of our components, making it easier for developers to understand and work with the UI elements of the project.

## Tech Stack

- Vite 5 + React 18 (main app)
- Next.js 14 (legacy)
- TypeScript
- Tailwind CSS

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
