import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  recordSessionForStreak,
  readStreak,
  hasSessionToday,
  computeWordMetrics,
  getMetricsSummary,
  updateWordStats,
  seedWordStats,
  healWordsSeen,
  writeWordsSeen,
  readAutoAdvanceCorrectSeconds,
  writeAutoAdvanceCorrectSeconds,
  readAutoAdvanceWrongSeconds,
  writeAutoAdvanceWrongSeconds,
  AUTO_ADVANCE_MAX_SECONDS,
  readActiveLevel,
  writeActiveLevel,
  readSessionFilter,
  writeSessionFilter,
  migrateStorage,
  readLearningRate,
  writeLearningRate,
  appendExerciseEvent,
  readExerciseLog,
  readSessionTimeout,
  writeSessionTimeout,
  readKnownWords,
  addKnownWord,
  removeKnownWord,
  readLevelSelected,
  writeLevelSelected,
  readWordsSeen,
  readFlipAnimation,
  writeFlipAnimation,
  readMobileFullView,
  writeMobileFullView,
  readKnownWordConfirmed,
  writeKnownWordConfirmed,
  readHardcoreMode,
  writeHardcoreMode,
  readStorageUsage,
  ExerciseEvent,
  WordsSeenStore,
} from './sessionStorage';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const setNow = (isoDate: string) =>
  vi.setSystemTime(new Date(`${isoDate}T12:00:00`));

describe('streak', () => {
  test('readStreak returns null when nothing has been recorded yet', () => {
    expect(readStreak()).toBeNull();
  });

  test('the first ever session starts a streak of 1', () => {
    setNow('2026-01-01');
    const { data, isNewDay } = recordSessionForStreak();
    expect(isNewDay).toBe(true);
    expect(data).toMatchObject({
      count: 1,
      bestCount: 1,
      lastSessionDate: '2026-01-01',
    });
  });

  test('a second session on the same day does not change the streak', () => {
    setNow('2026-01-01');
    recordSessionForStreak();
    const { data, isNewDay } = recordSessionForStreak();
    expect(isNewDay).toBe(false);
    expect(data.count).toBe(1);
  });

  test('a session on the following day extends the streak', () => {
    setNow('2026-01-01');
    recordSessionForStreak();
    setNow('2026-01-02');
    const { data, isNewDay } = recordSessionForStreak();
    expect(isNewDay).toBe(true);
    expect(data.count).toBe(2);
    expect(data.bestCount).toBe(2);
  });

  test('skipping a day resets the streak but keeps the best count', () => {
    setNow('2026-01-01');
    recordSessionForStreak();
    setNow('2026-01-02');
    recordSessionForStreak();
    setNow('2026-01-02T' + '00:00:00'); // still day 2, sanity no-op
    setNow('2026-01-04'); // skipped Jan 3
    const { data } = recordSessionForStreak();
    expect(data.count).toBe(1);
    expect(data.bestCount).toBe(2); // best streak preserved even though current reset
  });

  test('hasSessionToday reflects whether today already has a recorded session', () => {
    setNow('2026-01-01');
    expect(hasSessionToday()).toBe(false);
    recordSessionForStreak();
    expect(hasSessionToday()).toBe(true);
  });

  test('readStreak backfills a missing bestCount from legacy data', () => {
    localStorage.setItem(
      'crosslex:streak',
      JSON.stringify({ count: 3, lastSessionDate: '2026-01-01' }),
    );
    expect(readStreak()).toEqual({
      count: 3,
      bestCount: 0,
      lastSessionDate: '2026-01-01',
    });
  });

  test('does not use a >24h-but-same-calendar-day gap as "yesterday"', () => {
    // yesterdayDate() is computed as `now - 86_400_000`, a fixed 24h offset,
    // not a calendar-day subtraction — verifies that offset actually chains
    // streaks correctly across a real local-time day boundary.
    setNow('2026-01-01');
    recordSessionForStreak();
    setNow('2026-01-02');
    const { data } = recordSessionForStreak();
    expect(data.count).toBe(2);
  });
});

describe('computeWordMetrics', () => {
  const intro = (wordKey: string, ts = 0): ExerciseEvent => ({
    ts,
    sessionId: 1,
    wordKey,
    type: 'intro',
  });
  const exercise = (
    wordKey: string,
    correct: boolean,
    ts = 0,
  ): ExerciseEvent => ({
    ts,
    sessionId: 1,
    wordKey,
    type: 'exercise',
    exerciseType: 'meaningGuess',
    correct,
  });

  test('a word with no intro event is excluded entirely, even with exercise events', () => {
    const log = [exercise('a', true)];
    expect(computeWordMetrics(log)).toEqual({});
  });

  test('an introduced word with no correct answers is seedPlanted', () => {
    const log = [intro('a')];
    expect(computeWordMetrics(log)).toEqual({ a: 'seedPlanted' });
  });

  test('2-3 correct answers makes a word familiar', () => {
    const log = [intro('a'), exercise('a', true), exercise('a', true)];
    expect(computeWordMetrics(log)).toEqual({ a: 'familiar' });
  });

  test('4+ correct answers with the last two both correct makes a word wired', () => {
    const log = [
      intro('a'),
      exercise('a', true),
      exercise('a', true),
      exercise('a', true),
      exercise('a', true),
    ];
    expect(computeWordMetrics(log)).toEqual({ a: 'wired' });
  });

  test('4+ correct answers but a recent miss keeps a word familiar, not wired', () => {
    const log = [
      intro('a'),
      exercise('a', true),
      exercise('a', true),
      exercise('a', true),
      exercise('a', true),
      exercise('a', false), // most recent attempt breaks the "last two correct" gate
    ];
    expect(computeWordMetrics(log)).toEqual({ a: 'familiar' });
  });

  test('tracks multiple words independently', () => {
    const log = [
      intro('a'),
      exercise('a', true),
      exercise('a', true),
      exercise('a', true),
      exercise('a', true),
      intro('b'),
    ];
    expect(computeWordMetrics(log)).toEqual({ a: 'wired', b: 'seedPlanted' });
  });
});

describe('getMetricsSummary', () => {
  test('aggregates readiness counts across words', () => {
    const log: ExerciseEvent[] = [
      { ts: 0, sessionId: 1, wordKey: 'a', type: 'intro' },
      { ts: 0, sessionId: 1, wordKey: 'b', type: 'intro' },
      { ts: 0, sessionId: 1, wordKey: 'b', type: 'exercise', correct: true },
      { ts: 0, sessionId: 1, wordKey: 'b', type: 'exercise', correct: true },
    ];
    expect(getMetricsSummary(log)).toEqual({
      seedPlanted: 1,
      familiar: 1,
      wired: 0,
    });
  });

  test('returns all zeros for an empty log', () => {
    expect(getMetricsSummary([])).toEqual({
      seedPlanted: 0,
      familiar: 0,
      wired: 0,
    });
  });
});

describe('updateWordStats', () => {
  test('creates a fresh entry from no prior stats', () => {
    const result = updateWordStats({}, 'a', true);
    expect(result.a).toMatchObject({ count: 1, accuracy: 1 });
  });

  test('computes a running accuracy average across repeated updates', () => {
    let store: WordsSeenStore = {};
    store = updateWordStats(store, 'a', true); // 1/1
    store = updateWordStats(store, 'a', false); // 1/2
    store = updateWordStats(store, 'a', true); // 2/3
    expect(store.a.count).toBe(3);
    expect(store.a.accuracy).toBeCloseTo(2 / 3);
  });

  test('does not mutate the input store', () => {
    const store: WordsSeenStore = { a: { count: 1, accuracy: 1, lastSeen: 0 } };
    const result = updateWordStats(store, 'a', true);
    expect(result).not.toBe(store);
    expect(store.a.count).toBe(1);
  });
});

describe('seedWordStats', () => {
  test('adds a zeroed entry for a word with no prior stats', () => {
    const result = seedWordStats({}, 'a');
    expect(result.a).toMatchObject({ count: 0, accuracy: 0 });
  });

  test('is a no-op (same reference) when the word already has stats', () => {
    const store: WordsSeenStore = {
      a: { count: 5, accuracy: 0.5, lastSeen: 123 },
    };
    const result = seedWordStats(store, 'a');
    expect(result).toBe(store);
  });
});

describe('healWordsSeen', () => {
  test('drops entries for words no longer in the active pool', () => {
    localStorage.setItem(
      'crosslex:words_seen:b1',
      JSON.stringify({
        a: { count: 1, accuracy: 1, lastSeen: 0 },
        stale: { count: 1, accuracy: 1, lastSeen: 0 },
      }),
    );
    const healed = healWordsSeen(['a']);
    expect(healed).toEqual({ a: { count: 1, accuracy: 1, lastSeen: 0 } });
    expect(JSON.parse(localStorage.getItem('crosslex:words_seen:b1')!)).toEqual(
      healed,
    );
  });

  test('is a no-op (same reference, no write) when every entry is still in the pool', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    writeWordsSeen({ a: { count: 1, accuracy: 1, lastSeen: 0 } });
    setItemSpy.mockClear();
    const result = healWordsSeen(['a', 'b']);
    expect(result).toEqual({ a: { count: 1, accuracy: 1, lastSeen: 0 } });
    expect(setItemSpy).not.toHaveBeenCalled();
    setItemSpy.mockRestore();
  });
});

describe('auto-advance settings', () => {
  test('defaults: 4s for correct, 8s for wrong, when nothing is stored', () => {
    expect(readAutoAdvanceCorrectSeconds()).toBe(4);
    expect(readAutoAdvanceWrongSeconds()).toBe(8);
  });

  test('round-trips a written value', () => {
    writeAutoAdvanceCorrectSeconds(6);
    writeAutoAdvanceWrongSeconds(10);
    expect(readAutoAdvanceCorrectSeconds()).toBe(6);
    expect(readAutoAdvanceWrongSeconds()).toBe(10);
  });

  test('0 is a valid, meaningful value (auto-advance off) — not treated as falsy/missing', () => {
    writeAutoAdvanceCorrectSeconds(0);
    expect(readAutoAdvanceCorrectSeconds()).toBe(0);
  });

  test('clamps negative values up to 0 and values above the max down to it', () => {
    writeAutoAdvanceCorrectSeconds(-5);
    expect(readAutoAdvanceCorrectSeconds()).toBe(0);
    writeAutoAdvanceWrongSeconds(999);
    expect(readAutoAdvanceWrongSeconds()).toBe(AUTO_ADVANCE_MAX_SECONDS);
  });

  test('falls back to the default when the stored value is corrupt', () => {
    localStorage.setItem(
      'crosslex:auto_advance_correct_seconds',
      'not-a-number',
    );
    expect(readAutoAdvanceCorrectSeconds()).toBe(4);
  });
});

describe('writeActiveLevel', () => {
  // crosslex:session_filter is global, not leveled like words_seen/
  // exercise_log/known_words — its valid options (which themes exist, does
  // this level have verbs/adjectives at all) are level-dependent. A filter
  // left over from a previous level can silently narrow the new level's
  // pool to zero with no error — this is the regression this guards.
  test('clears the session filter as part of changing level', () => {
    writeSessionFilter('verbs_only');
    expect(readSessionFilter()).toBe('verbs_only');

    writeActiveLevel('b2');

    expect(readSessionFilter()).toBeNull();
  });

  test('clears a theme filter too, not just a part-of-speech one', () => {
    writeSessionFilter('health');
    writeActiveLevel('a1');
    expect(readSessionFilter()).toBeNull();
  });

  test('still writes the level itself alongside clearing the filter', () => {
    writeSessionFilter('trennbar');
    writeActiveLevel('a2');
    expect(readActiveLevel()).toBe('a2');
    expect(readSessionFilter()).toBeNull();
  });

  test('is a no-op on the filter when none was set', () => {
    expect(readSessionFilter()).toBeNull();
    writeActiveLevel('b1');
    expect(readSessionFilter()).toBeNull();
  });
});

// ─── migrateStorage ──────────────────────────────────────────────────────────

// The riskiest function in this file: it runs once against whatever a real
// user already has in localStorage, and a mistake here silently loses their
// progress. The legacy (pre-level) keys were unsuffixed; everything is now
// namespaced per CEFR level.
describe('migrateStorage', () => {
  const event: ExerciseEvent = {
    ts: 1,
    sessionId: 1,
    wordKey: 'wohnung',
    type: 'intro',
  };

  test('copies legacy unsuffixed data into the b1 namespace', () => {
    const store: WordsSeenStore = {
      wohnung: { count: 2, accuracy: 0.5, lastSeen: 10 },
    };
    localStorage.setItem('crosslex:words_seen', JSON.stringify(store));
    localStorage.setItem('crosslex:exercise_log', JSON.stringify([event]));
    localStorage.setItem('crosslex:known_words', JSON.stringify(['zug']));

    migrateStorage();

    expect(localStorage.getItem('crosslex:words_seen:b1')).toBe(
      JSON.stringify(store),
    );
    expect(localStorage.getItem('crosslex:exercise_log:b1')).toBe(
      JSON.stringify([event]),
    );
    expect(localStorage.getItem('crosslex:known_words:b1')).toBe(
      JSON.stringify(['zug']),
    );
  });

  test('leaves the legacy keys in place rather than deleting them', () => {
    localStorage.setItem('crosslex:known_words', JSON.stringify(['zug']));
    migrateStorage();
    expect(localStorage.getItem('crosslex:known_words')).toBe(
      JSON.stringify(['zug']),
    );
  });

  test('never overwrites namespaced data that already exists', () => {
    localStorage.setItem('crosslex:known_words', JSON.stringify(['legacy']));
    localStorage.setItem(
      'crosslex:known_words:b1',
      JSON.stringify(['current']),
    );

    migrateStorage();

    expect(localStorage.getItem('crosslex:known_words:b1')).toBe(
      JSON.stringify(['current']),
    );
  });

  test('skips the level wizard for a user who already had B1 data', () => {
    localStorage.setItem('crosslex:words_seen', JSON.stringify({}));
    migrateStorage();
    expect(readActiveLevel()).toBe('b1');
    expect(readLevelSelected()).toBe(true);
  });

  test('a fresh install gets the default level but still sees the wizard', () => {
    migrateStorage();
    expect(readActiveLevel()).toBe('b1');
    expect(readLevelSelected()).toBe(false);
  });

  test('does not reset a level the user has already chosen', () => {
    writeActiveLevel('a2');
    localStorage.setItem('crosslex:words_seen', JSON.stringify({}));

    migrateStorage();

    expect(readActiveLevel()).toBe('a2');
  });

  test('an empty-string legacy value is not treated as data to migrate', () => {
    localStorage.setItem('crosslex:known_words', '');
    migrateStorage();
    expect(localStorage.getItem('crosslex:known_words:b1')).toBeNull();
    expect(readLevelSelected()).toBe(false);
  });
});

// ─── Exercise log ────────────────────────────────────────────────────────────

// docs/session-loop.md: crosslex:exercise_log is append-only and is the
// source of truth for every metric. These tests assert *append* semantics
// deliberately — a test that wrote a whole array and compared equality would
// pass while encoding the opposite contract.
describe('exercise log', () => {
  const event = (ts: number, wordKey: string): ExerciseEvent => ({
    ts,
    sessionId: 1,
    wordKey,
    type: 'exercise',
    exerciseType: 'meaningGuess',
    correct: true,
  });

  test('reads as empty when nothing has been logged', () => {
    expect(readExerciseLog()).toEqual([]);
  });

  test('appending preserves every earlier event and adds the new one last', () => {
    appendExerciseEvent(event(1, 'wohnung'));
    appendExerciseEvent(event(2, 'zug'));
    appendExerciseEvent(event(3, 'arbeit'));

    expect(readExerciseLog().map(e => e.wordKey)).toEqual([
      'wohnung',
      'zug',
      'arbeit',
    ]);
  });

  test('never rewrites an existing entry, even for the same word', () => {
    appendExerciseEvent(event(1, 'wohnung'));
    appendExerciseEvent({ ...event(2, 'wohnung'), correct: false });

    const log = readExerciseLog();
    expect(log).toHaveLength(2);
    expect(log[0].correct).toBe(true);
    expect(log[1].correct).toBe(false);
  });

  test('is scoped per level: events logged at one level are invisible at another', () => {
    writeActiveLevel('b1');
    appendExerciseEvent(event(1, 'wohnung'));

    writeActiveLevel('a2');
    expect(readExerciseLog()).toEqual([]);

    writeActiveLevel('b1');
    expect(readExerciseLog()).toHaveLength(1);
  });

  test('a corrupt log reads as empty rather than throwing', () => {
    localStorage.setItem('crosslex:exercise_log:b1', 'not json');
    expect(readExerciseLog()).toEqual([]);
  });
});

// ─── Learning rate ───────────────────────────────────────────────────────────

describe('learning rate', () => {
  test('defaults to balanced when nothing is stored', () => {
    expect(readLearningRate()).toBe('balanced');
  });

  test.each(['review', 'easy', 'balanced', 'intensive'] as const)(
    'round-trips %s',
    rate => {
      writeLearningRate(rate);
      expect(readLearningRate()).toBe(rate);
    },
  );

  test('falls back to balanced for an unrecognised stored value', () => {
    localStorage.setItem('crosslex:learning_rate', 'turbo');
    expect(readLearningRate()).toBe('balanced');
  });

  test('survives a level change, being a cross-level preference', () => {
    writeLearningRate('intensive');
    writeActiveLevel('a2');
    expect(readLearningRate()).toBe('intensive');
  });
});

// ─── Session timeout ─────────────────────────────────────────────────────────

describe('session timeout', () => {
  test('defaults to 5 minutes when nothing is stored', () => {
    expect(readSessionTimeout()).toBe(5);
  });

  test('round-trips a written value', () => {
    writeSessionTimeout(12);
    expect(readSessionTimeout()).toBe(12);
  });

  test.each([
    ['zero', '0'],
    ['negative', '-3'],
    ['non-numeric', 'soon'],
    ['empty', ''],
  ])('falls back to 5 for a %s stored value', (_label, stored) => {
    localStorage.setItem('crosslex:session_timeout', stored);
    expect(readSessionTimeout()).toBe(5);
  });
});

// ─── Known words ─────────────────────────────────────────────────────────────

describe('known words', () => {
  test('reads as empty when none are marked', () => {
    expect(readKnownWords()).toEqual([]);
  });

  test('adds a word', () => {
    addKnownWord('wohnung');
    expect(readKnownWords()).toEqual(['wohnung']);
  });

  test('adding the same word twice does not duplicate it', () => {
    addKnownWord('wohnung');
    addKnownWord('wohnung');
    expect(readKnownWords()).toEqual(['wohnung']);
  });

  test('removes a word, leaving the others', () => {
    addKnownWord('wohnung');
    addKnownWord('zug');
    removeKnownWord('wohnung');
    expect(readKnownWords()).toEqual(['zug']);
  });

  test('removing a word that was never known is a no-op', () => {
    addKnownWord('zug');
    removeKnownWord('wohnung');
    expect(readKnownWords()).toEqual(['zug']);
  });

  test('is scoped per level', () => {
    writeActiveLevel('b1');
    addKnownWord('wohnung');

    writeActiveLevel('a2');
    expect(readKnownWords()).toEqual([]);

    writeActiveLevel('b1');
    expect(readKnownWords()).toEqual(['wohnung']);
  });

  test('a corrupt list reads as empty rather than throwing', () => {
    localStorage.setItem('crosslex:known_words:b1', '{oops');
    expect(readKnownWords()).toEqual([]);
  });
});

// ─── Level selection ─────────────────────────────────────────────────────────

describe('level', () => {
  test('defaults to b1 when no level has been stored', () => {
    expect(readActiveLevel()).toBe('b1');
  });

  test('falls back to b1 for a level outside the valid set', () => {
    localStorage.setItem('crosslex:level', 'c2');
    expect(readActiveLevel()).toBe('b1');
  });

  test.each(['a1', 'a2', 'b1', 'b2'] as const)('round-trips %s', level => {
    writeActiveLevel(level);
    expect(readActiveLevel()).toBe(level);
  });

  test('levelSelected is false until explicitly written', () => {
    expect(readLevelSelected()).toBe(false);
    writeLevelSelected();
    expect(readLevelSelected()).toBe(true);
  });

  test('words_seen is scoped per level', () => {
    writeActiveLevel('a2');
    writeWordsSeen({ haus: { count: 1, accuracy: 1, lastSeen: 0 } });

    expect(localStorage.getItem('crosslex:words_seen:a2')).not.toBeNull();
    expect(localStorage.getItem('crosslex:words_seen:b1')).toBeNull();

    writeActiveLevel('b1');
    expect(readWordsSeen()).toEqual({});
  });

  test('a corrupt words_seen store reads as empty rather than throwing', () => {
    localStorage.setItem('crosslex:words_seen:b1', 'nope');
    expect(readWordsSeen()).toEqual({});
  });
});

// ─── Boolean preferences ─────────────────────────────────────────────────────

// All four are global on purpose (docs/session-loop.md): cross-level user
// preferences, not per-level progress. Each stores the literal string 'true'
// and treats anything else as false, so an absent key and an explicit
// 'false' are indistinguishable by design.
describe('boolean preferences', () => {
  const prefs = [
    [
      'flip animation',
      readFlipAnimation,
      writeFlipAnimation,
      'crosslex:flip_animation',
    ],
    [
      'mobile full view',
      readMobileFullView,
      writeMobileFullView,
      'crosslex:mobile_full_view',
    ],
    [
      'hardcore mode',
      readHardcoreMode,
      writeHardcoreMode,
      'crosslex:hardcore_mode',
    ],
  ] as const;

  test.each(prefs)('%s defaults to false when unset', (_label, read) => {
    expect(read()).toBe(false);
  });

  test.each(prefs)('%s round-trips true and false', (_label, read, write) => {
    write(true);
    expect(read()).toBe(true);
    write(false);
    expect(read()).toBe(false);
  });

  test.each(prefs)(
    '%s treats an unexpected stored value as false',
    (_label, read, _write, key) => {
      localStorage.setItem(key, 'yes');
      expect(read()).toBe(false);
    },
  );

  test.each(prefs)('%s survives a level change', (_label, read, write) => {
    write(true);
    writeActiveLevel('a2');
    expect(read()).toBe(true);
  });

  // Write-once: there is no "un-confirm", so it has no boolean argument.
  test('knownWordConfirmed is false until confirmed, then stays true', () => {
    expect(readKnownWordConfirmed()).toBe(false);
    writeKnownWordConfirmed();
    expect(readKnownWordConfirmed()).toBe(true);
    writeActiveLevel('a2');
    expect(readKnownWordConfirmed()).toBe(true);
  });
});

// ─── Storage usage ───────────────────────────────────────────────────────────

describe('readStorageUsage', () => {
  test('reports the leveled keys for the active level, not another level', () => {
    writeActiveLevel('a2');
    const keys = readStorageUsage().map(row => row.key);

    expect(keys).toContain('crosslex:words_seen:a2');
    expect(keys).toContain('crosslex:exercise_log:a2');
    expect(keys).toContain('crosslex:known_words:a2');
    expect(keys).not.toContain('crosslex:words_seen:b1');
  });

  test('reports zero bytes for keys that hold nothing', () => {
    const row = readStorageUsage().find(
      r => r.key === 'crosslex:learning_rate',
    );
    expect(row?.bytes).toBe(0);
  });

  test('reports the byte size of what is actually stored', () => {
    writeLearningRate('intensive');
    const row = readStorageUsage().find(
      r => r.key === 'crosslex:learning_rate',
    );
    expect(row?.bytes).toBe('intensive'.length);
  });
});

// ─── Unavailable localStorage ────────────────────────────────────────────────

// Every accessor in this file wraps localStorage in try/catch, which only
// matters in the environments that motivated it: Safari private mode, a
// storage quota that is already full, or a browser with site data blocked.
// There, access throws rather than returning null. The contract is that the
// app degrades to defaults instead of crashing.
describe('when localStorage is unavailable', () => {
  const makeStorageThrow = () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
  };

  test('every reader falls back to its documented default', () => {
    makeStorageThrow();

    expect(readActiveLevel()).toBe('b1');
    expect(readLevelSelected()).toBe(false);
    expect(readLearningRate()).toBe('balanced');
    expect(readSessionTimeout()).toBe(5);
    expect(readSessionFilter()).toBeNull();
    expect(readWordsSeen()).toEqual({});
    expect(readExerciseLog()).toEqual([]);
    expect(readKnownWords()).toEqual([]);
    expect(readStreak()).toBeNull();
    expect(readFlipAnimation()).toBe(false);
    expect(readMobileFullView()).toBe(false);
    expect(readKnownWordConfirmed()).toBe(false);
    expect(readHardcoreMode()).toBe(false);
    expect(readAutoAdvanceCorrectSeconds()).toBe(4);
    expect(readAutoAdvanceWrongSeconds()).toBe(8);
  });

  test('every writer swallows the failure instead of propagating it', () => {
    makeStorageThrow();

    expect(() => {
      writeActiveLevel('a2');
      writeLevelSelected();
      writeLearningRate('easy');
      writeSessionTimeout(9);
      writeSessionFilter('health');
      writeSessionFilter(null);
      writeWordsSeen({});
      appendExerciseEvent({ ts: 1, sessionId: 1, wordKey: 'x', type: 'intro' });
      addKnownWord('x');
      removeKnownWord('x');
      writeFlipAnimation(true);
      writeMobileFullView(true);
      writeKnownWordConfirmed();
      writeHardcoreMode(true);
      writeAutoAdvanceCorrectSeconds(3);
      writeAutoAdvanceWrongSeconds(3);
      migrateStorage();
    }).not.toThrow();
  });

  test('recordSessionForStreak still returns usable data when it cannot persist', () => {
    makeStorageThrow();
    const { data, isNewDay } = recordSessionForStreak();
    expect(data.count).toBe(1);
    expect(isNewDay).toBe(true);
  });
});
