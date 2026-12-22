# AGENTS.md

This file provides guidance to coding agents (Claude Code and others) when working with code in this repository.

## Project

Crosslex is a vocabulary training platform. The code lives under `website/` as a Yarn 4 workspace monorepo.

## Commands

All commands run from `website/`.

```bash
# Dev servers
yarn dev:crosslex-react  # Main app (Vite React SPA)
yarn dev:storybook-react # React/Vite Storybook (port 6007)

# Builds
yarn build:crosslex-react   # Build React SPA (deployed to GitHub Pages)
yarn build:storybook-react  # Build React/Vite Storybook

# Testing (run inside a frontend package directory)
yarn test                # Vitest
yarn test:watch          # Watch mode
yarn test:ci             # CI mode with coverage
yarn test:update         # Update snapshots

# Formatting (from website/, covers the whole workspace)
yarn format              # Prettier --write
yarn format:check        # Prettier --check — CI runs this and fails on drift

# Tailwind class linting (from website/)
yarn lint:tw             # oxlint-tailwindcss — CI runs this; errors AND a 27th warning fail the build


# Linting (from website/, covers the whole workspace)
yarn lint:js             # ESLint — CI runs this; errors fail the build
```

To run a single test file: `yarn test <path-to-file>` from within the relevant package.

**Formatting and Tailwind linting are enforced.**
`.github/workflows/test.yml` runs `yarn format:check`, `yarn lint:js` and
`yarn lint:tw`, and fails the job on drift or on any lint *error*. A
`pre-commit` hook (`.githooks/pre-commit` → `lint-staged` → `eslint --fix`,
`oxlint --fix`, then Prettier, **in that order**) fixes staged files
automatically and blocks the commit on an unfixable error, so a normal commit
cannot introduce any of them.

**`yarn lint:js` notes.** The config is `eslint.config.mjs` at the workspace
root — flat config, ESLint 9. It is deliberately **not** type-aware: the
type-checked rule set needs a tsconfig per package and is far slower, and
`tsc --noEmit` already covers types. This catches what it cannot, chiefly
React hook order and dependency arrays. Three `react-hooks/exhaustive-deps`
warnings are known and left as warnings on purpose — adding a missing
dependency changes when an effect re-runs, which needs per-case thought.
`@typescript-eslint/no-explicit-any` is an **error** in application code and
scoped off for `lib/core/logging`, whose payload parameter is
`Record<string, any>` by intent. Note flat config is last-match-wins, so any
new override block has to go **after** the base block.

There are no per-package lint scripts any more: `eslint` is not resolvable
from a workspace under Yarn 4's node-modules linker unless that package
declares it, and the old `lint:js` scripts also pointed at a `test/` directory
that does not exist. One root script instead, like `format` and `lint:tw`. `core.hooksPath` is
wired by the root `prepare` script, so a fresh clone picks it up on
`yarn install`. Bypass with `git commit --no-verify` only when you mean it.

Prettier also sorts Tailwind classes (`prettier-plugin-tailwindcss`, reading
`config/tailwind/theme.css`), so expect class order to change on save. Classes
it does not recognise sort to the front — a useful tell for the dead classes
this project's replaced scales create. Note Prettier does **not** read
`.gitignore`; `website/.prettierignore` is what excludes build output and
generated code.

## Git Conventions

**Branch naming**: `<prefix>/<kebab-case-description>`. Always branch off freshly pulled `main` (`git checkout main && git pull origin main` first). One branch per logical concern — never stack on another feature branch.

| Prefix | Use for |
|---|---|
| `feat/` | New user-facing or product functionality |
| `fix/` | Bug fixes |
| `chore/` | Tooling, config, dependency bumps, docs restructuring — no behaviour change |
| `refactor/` | Code restructuring with no behaviour change |
| `docs/` | Documentation-only changes |

**Reference branches**: agent-built code kept only for diffing against (never merged) uses no prefix and a descriptive name, and is noted under Active plans below.

**"Ship it"**: shorthand for the full branch-to-main sequence — push the branch, open a PR, watch CI to green, merge, delete the remote branch, then `git checkout main && git pull origin main` and delete the local branch. Only run this on explicit instruction ("ship it" / "merge this" / equivalent) — never assume approval to merge just because a task is done.

## Architecture

The monorepo follows a layered frontend architecture (Feature-Sliced Design):

```
website/
├── sites/crosslex-react/   # Main app (Vite React SPA, deployed to GitHub Pages)
├── sites/storybook-react/  # React/Vite Storybook (port 6007, deployed to GitHub Pages under /storybook)
├── frontend/
│   ├── entities/         # Domain entities (data + UI)
│   ├── features/         # User-facing features
│   ├── pages/            # Page-level compositions
│   ├── widgets/          # Standalone UI blocks
│   └── shared/           # Reusable UI primitives (front-shared)
├── common/crosslex/view/ # Shared view logic across sites
├── lib/core/logging/     # ECS-formatted logger, used by the API
├── config/tailwind/      # Shared Tailwind theme (theme.css, CSS-first)
└── mock/data/            # Mock data for tests and Storybook
```

**Import conventions**: All packages are imported via `@whitelotus/*` path aliases (defined in `tsconfig.base.json`). `sites/crosslex-react/vite.config.ts` aliases each one to its `src` directory.

**Layer rules**: `entities` → `features` → `pages`/`widgets`. Shared utilities live in `lib/` or `frontend/shared/`. Do not import upward through layers.

**TypeScript**: Strict mode everywhere (`noImplicitAny`, `noUnusedLocals`, `noUnusedParameters`). Base config at `website/tsconfig.base.json`; each package extends it.

**Styling**: Tailwind CSS v4, CSS-first. The single source of truth is `config/tailwind/theme.css`, which each site pulls in with one `@import "@whitelotus/config-tailwindcss/theme.css"` plus its own `@source` globs. There is no `tailwind.config.js` anywhere in the repo, and no PostCSS config — the Vite builds use `@tailwindcss/vite`. Prettier is set to 80-char width, single quotes, trailing commas.

**Package naming & layout**: workspace directories follow `<layer>/<product>` (e.g. `backend/runtime/crosslex`, `backend/api/crosslex`, `common/crosslex/view`). Product-specific packages always carry the product qualifier — backends are named for the product/domain they serve, never for a consuming client or repo. Package names follow `@whitelotus/<layer>-<rest>` (`back-*`, `front-*`, `common-*`, `lib-*`, `config-*`) — match the existing aliases in `tsconfig.base.json`.

**Creating a new package**: (1) add its path to `workspaces` in `website/package.json` — prefer a glob (`backend/api/*`) so future siblings need no edit; (2) add its `@whitelotus/*` alias to `tsconfig.base.json` paths; (3) declare `jest`/`ts-jest`/`@types/jest` in its own `devDependencies` — root-level jest is not resolvable from workspaces under Yarn 4's node-modules linker.

**IMPORTANT — `front-shared` has two index files**: When adding a new export to `frontend/shared/src/UI/`, update BOTH `frontend/shared/src/UI/index.ts` AND `frontend/shared/src/index.ts` (the root index has an explicit named list). Missing the root index causes build failures in consuming packages.

**`yarn lint:tw` is the guard for the problem below.** `oxlint-tailwindcss`
reads `config/tailwind/theme.css`, so it knows which classes this project
actually defines and flags the ones that silently compile to nothing. Run it
before assuming a utility works. It is also wired into the pre-commit hook and
CI. Two things to know about its configuration:

- `no-unknown-classes` and `no-hardcoded-colors` are **`warn`** — there are 26
  known pre-existing violations, listed as a burn-down in
  `2026-12-13-oxlint-tailwindcss.md`. Every other rule is **`error`** and
  currently at zero, so CI fails on any new one.
- **A 27th warning fails the build.** `lint:tw` carries
  `--max-warnings 26`, so the known violations pass but any *net-new* dead
  class or hardcoded colour breaks CI. That is the gate: adding to the
  warnings is not possible without also lowering the budget, which is the
  wrong direction. **When you burn one down, lower the number** — the budget
  only ratchets tighter. Flip `no-unknown-classes` to `error` and drop the
  flag once it reaches zero. Caveat: it is a *count*, so removing one dead
  class and adding another nets out — review still matters.
- `enforce-sort-order` is **off** on purpose: `prettier-plugin-tailwindcss`
  already sorts classes on every commit, and one owner per concern avoids two
  tools fighting. If you run `oxlint --fix`, run `yarn format` after it — its
  shorthand rewrites change class strings that then need re-sorting.

For a genuinely non-Tailwind class (a `querySelector` hook, say), annotate the
line with `// oxlint-disable-next-line tailwindcss/<rule>` and say why —
see `TabbedCarousel.tsx` for the pattern.

**Agents get told immediately.** `.claude/settings.json` registers a
`PostToolUse` hook on `Edit|Write` that runs `oxlint` and `eslint` on the file
just written and feeds any finding straight back, so a dead class surfaces in
the same turn it was typed rather than at commit. It only inspects
`.ts`/`.tsx` under `website/` and is silent otherwise. This covers Claude Code
sessions only — the pre-commit hook and CI are what cover everyone else, so
all three layers matter.

**IMPORTANT — custom Tailwind scale**: This project *replaces* (not extends) almost every default Tailwind scale, so stock utilities like `mb-6`, `gap-8` or `text-base` compile to **no CSS at all** and fail silently. Before using any utility class, read `config/tailwind/theme.css` to check the actual values. Each replaced scale is cleared with `--<namespace>-*: initial` before redefinition, so anything absent from that file does not exist. Key overrides:
- `--text-*` (fontSize): `text-sm` = 1rem (16px), `text-md` = 1.555rem (~25px), `text-lg` = 2.111rem (~34px) — these are NOT standard Tailwind sizes
- `--spacing-*`: 0, 5=2px, 10=4px, 15=6px, 20=8px, 30=12px, 40=16px,
  50=24px, 60=32px, 70=40px, 80=48px, 90=64px, 100=72px, 110=96px,
  120=112px, 130=128px, 140=144px, 150=160px — unitless numbers, not rems.
  (This list previously stopped at 60, which made the larger steps look
  nonexistent.)
- `--breakpoint-*` (screens): sm=375px, md=768px, lg=992px, xl=1280px

## CI

GitHub Actions (`.github/workflows/publish.yml`) builds `crosslex-react` plus `storybook-react` (copied into `dist/storybook`) and deploys both to GitHub Pages on push to `main`. `VITE_BASE` is `/` in CI — the site is served from the custom domain crosslex.app, not a Pages subpath. The same workflow builds Storybook and copies it to `dist/storybook`, published at crosslex.app/storybook.

## FSD Component Rules

Before creating any new component:

1. **Search existing slices first** — check `shared`, `entities`, `features`, `widgets` for anything reusable
2. **Place in the correct slice**:
   - `shared` — pure UI primitives, no business logic (Button, Card, Text)
   - `entities` — domain UI tied to a concept (WordIntro, MeaningGuessQuestion)
   - `features` — interactive behaviour (FlipCardToTarget, PaletteSwitcher)
   - `widgets` — standalone self-contained UI blocks
   - `pages` — composition only, no logic
3. **Never duplicate** — if a component exists in a lower slice, use it
4. **Never import upward** — pages import features/entities/shared; features import entities/shared; entities import shared only
5. **When in doubt, ask** which slice a new component belongs to before creating it

## Feature & Content Docs

Detailed guides live in `docs/` — read the relevant one **before** touching the code it covers:

- **Word content** (`mock/data/src/learnPage/`, themes, A2/B1 guidelines, trennbar rules): read `docs/word-content.md` before adding or editing any word data.
- **Session loop** (`frontend/features/src/Session/`, the Session* widgets): read `docs/session-loop.md` before changing scheduling, exercises, or their storage. Invariant: the `crosslex:exercise_log` localStorage entry is **append-only** — never mutate or rewrite existing events.
- **Alpha announcement widget** (`frontend/widgets/src/Crosslex/AlphaAnnouncement/`): read `docs/alpha-announcement.md`.
- **Analytics** (the Cloudflare beacon, `public/privacy.html`, cookie-banner
  and Impressum implications): read `docs/analytics.md` before adding any
  tracking, event or third-party script. Any new third-party script, network
  request or stored field also obliges an update to
  `docs/art-30-processing-record.md` — the Art. 30 record is wrong the moment
  the code changes, not when a year passes. Key invariant: **nothing about a
  user's learning leaves their device**, and nothing analytics-related may
  write to the device — doing so would require a real consent banner where
  today there is correctly none.

## Release Rule — Changelog Before Merge

**Before merging any feature branch:** bump `CURRENT_BUILD_ID` in `frontend/widgets/src/Crosslex/AlphaAnnouncement/changelog.ts` and add a matching `CHANGELOG` entry so returning alpha users are notified of the change. Treat it as part of the feature work, not an afterthought. Full workflow: `docs/alpha-announcement.md`.

## Roadmap

Pending features and tech debt live in `ROADMAP.md`. It is backlog, not instructions — consult it only when asked to plan or pick up new work.

## Plans

**Always write implementation plans to their own Markdown files** before starting non-trivial work. Use `~/.claude/plans/` (the auto-generated path from `/plan`) or a path of your choosing. Reference the plan file here once created.

### Active plans

- `2026-07-18-backend-build-order.md` — dependency-ordered build chart for the NestJS/GraphQL/RDS/JWT backend (companion to `2026-07-15-nestjs-backend-architecture.md`). Akshay implements each phase himself for interview depth; agents instruct and review, not write. Reference branch `backend-api-skeleton` holds an agent-built Phase 1 skeleton for diffing only — never merge it.
- `2026-09-20-adjective-komparation-module.md` — structured Komparation (comparative/superlative) data module for adjectives, first pass at the "Adjective degrees" icebox item. Data + passive display only; no exercise type yet. Several open decisions (field shape, backfill scope, card label) still need confirmation before implementation starts.
- `2026-10-04-vitest-migration.md` — Jest → Vitest migration across all 20 Jest-using packages, tiered by risk (plain Node → jsdom/React → real tests → Vite-native app → Next.js preset → NestJS decorators). Driven by Jest's inability to report coverage for a package with zero test files; Vitest's `coverage.include` handles this natively. **Complete** — merged as #116, with the pure-data coverage exclusions in #117. Kept for the findings it records (the `jsx: "preserve"` coverage trap, the root-workspace fan-out recursion) and the open items at the end.
- `2026-12-11-tranche-a-unit-test-coverage.md` — raising coverage by writing tests, now that exclusions are exhausted (62 `index.ts` barrels contribute 0 statements between them). Tranche A is everything testable with no new dependencies: `sessionStorage.ts` (88 uncovered, suite already exists), `backend/api/crosslex` (83), `lib/core/logging` (78), plus three small packages. Targets 1-3 are done (`sessionStorage.ts`, `backend/api/crosslex`, `lib/core/logging`); `lib/core/types` was deleted unused rather than tested. The tranche A/B split predates #119, which installed `@testing-library/react` in the four frontend packages and so unblocked component tests early — the pure-logic targets are unaffected. Branch `chore/tranche-a-unit-test-coverage`.
