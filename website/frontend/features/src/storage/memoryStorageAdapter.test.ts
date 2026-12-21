import { describe, expect, it } from 'vitest';

import { createMemoryAdapter } from './memoryStorageAdapter';
import type { ExerciseEvent } from '../Session/sessionStorage';

const event = (ts: number, wordKey: string): ExerciseEvent => ({
  ts,
  sessionId: 1,
  wordKey,
  type: 'intro',
});

describe('defaults', () => {
  it('starts from the same defaults the real storage falls back to', () => {
    // These have to match sessionStorage.ts's read* fallbacks, or a story or
    // test renders a component in a state the app can never actually be in.
    const snapshot = createMemoryAdapter().read();

    expect(snapshot).toMatchObject({
      exerciseLog: [],
      wordsSeen: {},
      streak: null,
      activeLevel: 'b1',
      learningRate: 'balanced',
      sessionFilter: null,
      knownWords: [],
      sessionTimeout: 5,
      autoAdvanceCorrectSeconds: 4,
      autoAdvanceWrongSeconds: 8,
      flipAnimation: false,
      hardcoreMode: false,
      mobileFullView: false,
      knownWordConfirmed: false,
    });
  });

  it('accepts a partial seed, keeping the rest of the defaults', () => {
    const snapshot = createMemoryAdapter({ activeLevel: 'a1' }).read();

    expect(snapshot.activeLevel).toBe('a1');
    expect(snapshot.sessionTimeout).toBe(5);
  });
});

describe('read', () => {
  it('hands back a copy, so a caller cannot mutate the adapter', () => {
    // Components receive this object as React state; if read() returned the
    // live snapshot, a consumer mutating it would change stored state
    // invisibly and without a re-render.
    const adapter = createMemoryAdapter();

    const first = adapter.read();
    first.knownWords.push('smuggled');

    expect(adapter.read().knownWords).toEqual([]);
  });
});

describe('writes', () => {
  it('round-trips each scalar setting', () => {
    const a = createMemoryAdapter();

    a.writeLearningRate('intensive');
    a.writeSessionTimeout(12);
    a.writeAutoAdvanceCorrectSeconds(2);
    a.writeAutoAdvanceWrongSeconds(9);
    a.writeFlipAnimation(true);
    a.writeHardcoreMode(true);
    a.writeMobileFullView(true);
    a.writeKnownWordConfirmed();

    expect(a.read()).toMatchObject({
      learningRate: 'intensive',
      sessionTimeout: 12,
      autoAdvanceCorrectSeconds: 2,
      autoAdvanceWrongSeconds: 9,
      flipAnimation: true,
      hardcoreMode: true,
      mobileFullView: true,
      knownWordConfirmed: true,
    });
  });

  it('clears the session filter when the level changes', () => {
    // Mirrors sessionStorage.ts's writeActiveLevel. A filter's valid options
    // are level-dependent, so a stale one silently narrows the new level's
    // pool — in the worst case to nothing.
    const a = createMemoryAdapter({ sessionFilter: 'verbs_only' });

    a.writeActiveLevel('a2');

    expect(a.read()).toMatchObject({ activeLevel: 'a2', sessionFilter: null });
  });

  it('keeps a filter set directly', () => {
    const a = createMemoryAdapter();

    a.writeSessionFilter('health');

    expect(a.read().sessionFilter).toBe('health');
  });

  it('replaces the words-seen store wholesale', () => {
    const a = createMemoryAdapter();

    a.writeWordsSeen({ wohnung: { count: 1, accuracy: 1, lastSeen: 0 } });

    expect(Object.keys(a.read().wordsSeen)).toEqual(['wohnung']);
  });
});

describe('exercise log', () => {
  it('appends rather than replacing', () => {
    // The real log is append-only (docs/session-loop.md) and every metric is
    // derived from it, so the in-memory stand-in has to behave the same or
    // stories and tests exercise semantics the app does not have.
    const a = createMemoryAdapter();

    a.appendExerciseEvent(event(1, 'wohnung'));
    a.appendExerciseEvent(event(2, 'zug'));

    expect(a.read().exerciseLog.map(e => e.wordKey)).toEqual([
      'wohnung',
      'zug',
    ]);
  });

  it('appends onto a seeded log', () => {
    const a = createMemoryAdapter({ exerciseLog: [event(1, 'seeded')] });

    a.appendExerciseEvent(event(2, 'added'));

    expect(a.read().exerciseLog).toHaveLength(2);
  });
});

describe('known words', () => {
  it('adds a word', () => {
    const a = createMemoryAdapter();

    a.addKnownWord('wohnung');

    expect(a.read().knownWords).toEqual(['wohnung']);
  });

  it('does not duplicate an already-known word', () => {
    const a = createMemoryAdapter();

    a.addKnownWord('wohnung');
    a.addKnownWord('wohnung');

    expect(a.read().knownWords).toEqual(['wohnung']);
  });

  it('removes a word, leaving the others', () => {
    const a = createMemoryAdapter({ knownWords: ['wohnung', 'zug'] });

    a.removeKnownWord('wohnung');

    expect(a.read().knownWords).toEqual(['zug']);
  });

  it('ignores removal of a word that was never known', () => {
    const a = createMemoryAdapter({ knownWords: ['zug'] });

    a.removeKnownWord('wohnung');

    expect(a.read().knownWords).toEqual(['zug']);
  });
});

describe('streak', () => {
  it('starts a streak at one on the first recorded session', () => {
    const a = createMemoryAdapter();

    const { data, isNewDay } = a.recordSessionForStreak();

    expect(data.count).toBe(1);
    expect(data.bestCount).toBe(1);
    expect(isNewDay).toBe(true);
  });

  it('is idempotent within the same day', () => {
    const a = createMemoryAdapter();

    a.recordSessionForStreak();
    const second = a.recordSessionForStreak();

    expect(second.isNewDay).toBe(false);
    expect(second.data.count).toBe(1);
  });

  it('extends a streak recorded yesterday', () => {
    const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString(
      'sv',
    );
    const a = createMemoryAdapter({
      streak: { count: 4, bestCount: 4, lastSessionDate: yesterday },
    });

    expect(a.recordSessionForStreak().data.count).toBe(5);
  });

  it('resets a broken streak but keeps the best count', () => {
    // The best count is the one number a lapse should not take away.
    const a = createMemoryAdapter({
      streak: { count: 9, bestCount: 9, lastSessionDate: '2020-01-01' },
    });

    const { data } = a.recordSessionForStreak();

    expect(data.count).toBe(1);
    expect(data.bestCount).toBe(9);
  });
});
