import { act, cleanup, render, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import {
  CrosslexStorageProvider,
  useCrosslexStorage,
} from './CrosslexStorageContext';
import { createMemoryAdapter } from './memoryStorageAdapter';
import type { MemoryStorageAdapter } from './memoryStorageAdapter';
import type { StorageSnapshot } from './storagePort';
import type { ExerciseEvent } from '../Session/sessionStorage';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as the component suites.
afterEach(cleanup);

const intro = (wordKey: string): ExerciseEvent => ({
  ts: 1,
  sessionId: 1,
  wordKey,
  type: 'intro',
});

const exercise = (wordKey: string, correct: boolean): ExerciseEvent => ({
  ts: 2,
  sessionId: 1,
  wordKey,
  type: 'exercise',
  exerciseType: 'meaningGuess',
  correct,
});

function setup(initial: Partial<StorageSnapshot> = {}) {
  const adapter = createMemoryAdapter(initial);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );
  const { result, rerender } = renderHook(() => useCrosslexStorage(), {
    wrapper,
  });

  return { result, rerender, adapter };
}

describe('the hook outside a provider', () => {
  it('throws rather than returning undefined', () => {
    // A silent undefined would surface as "cannot read property of
    // undefined" somewhere far from the actual mistake. React 18 reports the
    // deliberate throw through a real DOM event, so jsdom echoes a stack to
    // stderr even though the test passes — an error boundary does not
    // suppress it, and neither does mocking console.error.
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useCrosslexStorage())).toThrow(
      /must be used inside <CrosslexStorageProvider>/,
    );

    quiet.mockRestore();
  });
});

describe('initial snapshot', () => {
  it('exposes what the adapter holds', () => {
    const { result } = setup({ activeLevel: 'a2', learningRate: 'intensive' });

    expect(result.current.activeLevel).toBe('a2');
    expect(result.current.learningRate).toBe('intensive');
  });

  it('reads the adapter once, not on every render', () => {
    // The initial state is a lazy useState initialiser. Calling read() on
    // each render would both cost a localStorage round-trip per render and
    // quietly discard in-memory state.
    const adapter = createMemoryAdapter();
    const spy = vi.spyOn(adapter, 'read');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <CrosslexStorageProvider adapter={adapter}>
        {children}
      </CrosslexStorageProvider>
    );

    const { rerender } = renderHook(() => useCrosslexStorage(), { wrapper });
    rerender();
    rerender();

    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('writes update adapter and React state together', () => {
  it('persists and re-renders for a scalar setting', () => {
    // The whole point of the provider: a consumer must see the new value
    // without reloading, and the adapter must have it for the next mount.
    const { result, adapter } = setup();

    act(() => result.current.writeLearningRate('review'));

    expect(result.current.learningRate).toBe('review');
    expect(adapter.read().learningRate).toBe('review');
  });

  it('clears the session filter in state when the level changes', () => {
    // adapter.writeActiveLevel clears the persisted filter; the provider
    // patches the in-memory snapshot to match, so a consumer that does not
    // reload cannot read a stale filter.
    const { result, adapter } = setup({ sessionFilter: 'verbs_only' });

    act(() => result.current.writeActiveLevel('a1'));

    expect(result.current.activeLevel).toBe('a1');
    expect(result.current.sessionFilter).toBeNull();
    expect(adapter.read().sessionFilter).toBeNull();
  });

  it('appends an exercise event to both', () => {
    const { result, adapter } = setup();

    act(() => result.current.appendExerciseEvent(intro('wohnung')));
    act(() => result.current.appendExerciseEvent(intro('zug')));

    expect(result.current.exerciseLog.map(e => e.wordKey)).toEqual([
      'wohnung',
      'zug',
    ]);
    expect(adapter.read().exerciseLog).toHaveLength(2);
  });

  // Each of these is a hand-written pair: call the adapter, then patch one
  // key of the snapshot. Patching the wrong key is the bug this table is for
  // — it would persist correctly and leave the UI showing the old value.
  it.each([
    ['writeSessionFilter', 'health', 'sessionFilter'],
    ['writeSessionTimeout', 20, 'sessionTimeout'],
    ['writeAutoAdvanceCorrectSeconds', 2, 'autoAdvanceCorrectSeconds'],
    ['writeAutoAdvanceWrongSeconds', 9, 'autoAdvanceWrongSeconds'],
    ['writeFlipAnimation', true, 'flipAnimation'],
    ['writeHardcoreMode', true, 'hardcoreMode'],
    ['writeMobileFullView', true, 'mobileFullView'],
  ] as const)(
    '%s updates %s in state and in the adapter',
    (fn, value, field) => {
      const { result, adapter } = setup();

      act(() => (result.current[fn] as (v: typeof value) => void)(value));

      expect(result.current[field]).toEqual(value);
      expect(adapter.read()[field]).toEqual(value);
    },
  );

  it('marks the known-word confirmation as seen', () => {
    // No argument and no "unset" path: it only ever flips to true.
    const { result, adapter } = setup();

    act(() => result.current.writeKnownWordConfirmed());

    expect(result.current.knownWordConfirmed).toBe(true);
    expect(adapter.read().knownWordConfirmed).toBe(true);
  });

  it('replaces the words-seen store wholesale', () => {
    const { result, adapter } = setup();
    const store = { wohnung: { count: 1, accuracy: 1, lastSeen: 0 } };

    act(() => result.current.writeWordsSeen(store));

    expect(result.current.wordsSeen).toEqual(store);
    expect(adapter.read().wordsSeen).toEqual(store);
  });

  it('adds a new known word to state', () => {
    const { result, adapter } = setup();

    act(() => result.current.addKnownWord('wohnung'));

    expect(result.current.knownWords).toEqual(['wohnung']);
    expect(adapter.read().knownWords).toEqual(['wohnung']);
  });

  it('does not duplicate an already-known word in state', () => {
    const { result } = setup({ knownWords: ['wohnung'] });

    act(() => result.current.addKnownWord('wohnung'));

    expect(result.current.knownWords).toEqual(['wohnung']);
  });

  it('removes a known word from state', () => {
    const { result, adapter } = setup({ knownWords: ['wohnung', 'zug'] });

    act(() => result.current.removeKnownWord('wohnung'));

    expect(result.current.knownWords).toEqual(['zug']);
    expect(adapter.read().knownWords).toEqual(['zug']);
  });

  it('records a streak and returns the result to the caller', () => {
    const { result } = setup();

    let returned: { isNewDay: boolean } | undefined;
    act(() => {
      returned = result.current.recordSessionForStreak();
    });

    expect(returned?.isNewDay).toBe(true);
    expect(result.current.streak?.count).toBe(1);
  });
});

describe('derived values', () => {
  it('summarises readiness from the exercise log', () => {
    // Four correct answers with the last two correct is "wired" per
    // computeWordMetrics; the provider exposes that without the consumer
    // touching the log.
    const log = [
      intro('wohnung'),
      exercise('wohnung', true),
      exercise('wohnung', true),
      exercise('wohnung', true),
      exercise('wohnung', true),
    ];
    const { result } = setup({ exerciseLog: log });

    expect(result.current.wordMetrics.wohnung).toBe('wired');
    expect(result.current.metricsSummary).toMatchObject({ wired: 1 });
  });

  it('recomputes readiness after an append', () => {
    const { result } = setup({ exerciseLog: [intro('wohnung')] });
    expect(result.current.wordMetrics.wohnung).toBe('seedPlanted');

    act(() => result.current.appendExerciseEvent(exercise('wohnung', true)));
    act(() => result.current.appendExerciseEvent(exercise('wohnung', true)));

    expect(result.current.wordMetrics.wohnung).toBe('familiar');
  });

  it('reports practicedToday only for a streak dated today', () => {
    const today = new Date().toLocaleDateString('sv');

    expect(
      setup({ streak: { count: 1, bestCount: 1, lastSessionDate: today } })
        .result.current.practicedToday,
    ).toBe(true);
    cleanup();
    expect(
      setup({
        streak: { count: 1, bestCount: 1, lastSessionDate: '2020-01-01' },
      }).result.current.practicedToday,
    ).toBe(false);
  });

  it('reports practicedToday as false with no streak at all', () => {
    expect(setup().result.current.practicedToday).toBe(false);
  });
});

describe('refresh', () => {
  it("pulls state the adapter changed behind the provider's back", () => {
    // SettingsPanel's storage controls clear data through the adapter
    // directly; refresh is how the UI catches up without a reload.
    const { result, adapter } = setup();

    adapter.writeLearningRate('intensive');
    expect(result.current.learningRate).toBe('balanced');

    act(() => result.current.refresh());

    expect(result.current.learningRate).toBe('intensive');
  });
});

describe('a swapped adapter', () => {
  it('routes writes to the current adapter, not the one from first render', () => {
    // The context value is memoised, and `adapter` is one of its closures.
    // With `adapter` missing from the dependency list, the memo keeps calling
    // whichever adapter was present on the first render. The app constructs
    // its adapter at module scope (App.tsx:43), so identity is stable today
    // and nothing breaks — but a future caller creating one inline in JSX
    // would silently write to a discarded object.
    const first = createMemoryAdapter();
    const second = createMemoryAdapter();

    const Harness = ({ adapter }: { adapter: MemoryStorageAdapter }) => (
      <CrosslexStorageProvider adapter={adapter}>
        <Consumer />
      </CrosslexStorageProvider>
    );
    let write: ((rate: 'review') => void) | undefined;
    const Consumer = () => {
      write = useCrosslexStorage().writeLearningRate;
      return null;
    };

    const { rerender } = render(<Harness adapter={first} />);
    rerender(<Harness adapter={second} />);
    act(() => write?.('review'));

    expect(second.read().learningRate).toBe('review');
    expect(first.read().learningRate).toBe('balanced');
  });
});
