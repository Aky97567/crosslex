# Tranche A — pure-logic test coverage

Branch: `chore/tranche-a-unit-test-coverage`

## Why this tranche

After the Jest → Vitest migration (#116) and the pure-data exclusions
(#117), coverage was **347/2058 statements = 16.9%** across 219 files in 16
packages. Since then: `sessionStorage.ts` took it to 21.1% (this branch),
and **#119 added `@testing-library/react` plus 8 component render tests**,
putting it at **575/2058 = 27.9%**.

Raising it further cannot come from exclusions: the obvious remaining
candidates are worthless — 62 `index.ts` barrels contribute **0** statements
between them, and `*.styles.ts(x)` contributes 4. The number only moves now
by writing tests.

Tranche A is everything testable **without adding a single dependency**.

> **Superseded in part by #119.** When this plan was written,
> `@testing-library/react` was installed nowhere, so every React component
> sat behind an infrastructure step. #119 installed it in `entities`,
> `features`, `shared` and `widgets` and added 8 component render tests, so
> the tranche A/B split no longer tracks "has test infrastructure". Tranche
> A still describes the *pure-logic* targets below, which remain valid and
> untouched by #119. Two details from #119 worth carrying forward: this repo
> runs `globals: false`, so Testing Library's automatic cleanup never
> registers and every component test file needs an explicit
> `afterEach(cleanup)`; and jsdom implements no scrolling, so
> `Element.scrollTo` must be stubbed.

## Targets, cheapest first

| # | Target | Uncovered stmts | Why it's cheap |
|---|---|---|---|
| ~~1~~ | ~~`frontend/features` → `Session/sessionStorage.ts`~~ | ~~88~~ | **Done** — 240/240, 100%. Mutation-verified. |
| 2 | `backend/api/crosslex` | 83 | `@nestjs/testing` already wired, 6 specs already pass, swc transform proven. |
| 3 | `lib/core/logging` | 78 | Plain Node classes (`LogManager` is 50 of it). No DOM, no mocks. |
| 4 | `lib/core/types` | 50 | Not types-only despite the name: `check.ts` holds a JSON-schema `Validator`, `guard.ts` real guards. Pure functions. |
| 5 | `backend/runtime/crosslex` | 16 | Small, plain Node. |
| 6 | `common/crosslex/view` | 13 | Small. |
| 7 | `lib/system/app` | 8 | Small. |
| 8 | `lib/core/perf` | 7 | Small. |

**343 statements available, 255 of them still outstanding** after target 1.
From the post-#119 baseline of 27.9%, clearing the rest would reach
830/2058 ≈ **40%**. Treat that as a ceiling, not a target — some of it is
error branches that cost more to reach than they're worth.

## Target 1 detail: `sessionStorage.ts`

88 uncovered statements over 83 lines. Mapped to their exported symbol:

| Uncovered lines | Symbol |
|---|---|
| 12 | `migrateStorage` |
| 7 | `readLearningRate` |
| 6 | `appendExerciseEvent` |
| 5 | `readSessionTimeout` |
| 4 each | `readExerciseLog`, `readKnownWords`, `addKnownWord` |
| 3 each | `readLevelSelected`, `removeKnownWord`, `readFlipAnimation`, `readMobileFullView`, `readKnownWordConfirmed`, `readHardcoreMode`, `readStorageUsage` |
| 2 each | `writeLevelSelected`, `writeLearningRate`, `writeSessionTimeout`, `writeFlipAnimation`, `writeMobileFullView`, `writeKnownWordConfirmed`, `writeHardcoreMode` |
| 1 each | `readSessionFilter`, `readActiveLevel`, `readWordsSeen`, `readAutoAdvanceCorrectSeconds`, `readAutoAdvanceWrongSeconds`, `readStreak` |

The shape is clear: the **read/write preference pairs are almost entirely
untested** (each read has an uncovered parse/default path, each write an
uncovered serialize path), and `migrateStorage` — the riskiest function in
the file — has no coverage at all.

Suggested order within this file:

1. **The read/write pairs** (~45 statements). Mechanical and table-driven:
   for each key, assert round-trip, the default when absent, and the
   default when the stored value is malformed. One `test.each` table could
   cover most of them.
2. **`migrateStorage`** (12). Highest risk, deserves real thought rather
   than a round-trip table — it mutates existing users' stored state.
3. **`appendExerciseEvent`** (6) and `readExerciseLog` (4). See the
   invariant below.
4. **`addKnownWord` / `removeKnownWord`** (7).

## Invariants these tests must encode, not break

From `docs/session-loop.md` — read it before writing anything here:

- **`crosslex:exercise_log` is append-only.** It is the source of truth for
  all metrics and is never mutated, only appended. A test for
  `appendExerciseEvent` must assert *append* semantics (existing events
  preserved, new one added at the end). A test that writes a whole array
  and asserts equality would pass while encoding the opposite contract.
- **`leveledKey()` scoping is part of the contract.** `crosslex:words_seen`,
  `crosslex:exercise_log` and `crosslex:known_words` are scoped per CEFR
  level via a `:{level}` suffix. Tests must not assume a bare key name.
- **`crosslex:session_filter` resets on level change**, and that is the one
  key that needs it — already regression-tested in the existing
  `writeActiveLevel` suite. Don't duplicate it.
- **These keys are deliberately global** and must stay untouched by level
  changes: `learning_rate`, `hardcore_mode`, `session_timeout`,
  `auto_advance_correct_seconds`/`auto_advance_wrong_seconds`,
  `flip_animation`, `mobile_full_view`, `known_word_confirmed`,
  `coach_marks`, streak data. A test asserting one of these *is* cleared
  would be encoding a bug.

## Mechanics already in place

- `frontend/features` runs `environment: 'jsdom'`, so `localStorage` is
  real and `beforeEach` already calls `localStorage.clear()`.
- `vi.useFakeTimers()` / `vi.setSystemTime()` are already used in the
  existing suite for date-dependent assertions.
- Globals are **imported explicitly** from `'vitest'` in this repo, not
  enabled via `globals: true`. Match that.
- `yarn test` / `yarn test:coverage` from within the package; the root
  `yarn test --coverage` runs the whole fan-out.

## Out of scope

- **Tranche B — React components.** No longer blocked: #119 installed
  `@testing-library/react` in the four frontend packages. Remaining gaps
  are `widgets` 290, `entities` 173, `shared` 128, `pages-react` 70 (no RTL
  yet), `crosslex-react` 59 (no RTL yet), plus the React parts of
  `features`.
- **Tranche C — `lib/external/next`** (176). Next.js server bindings
  serving the legacy app; lowest value.

## Release note

Tests-only, no user-facing change, so no `CURRENT_BUILD_ID` bump is
expected — confirm before merging, since that call has gone both ways.
