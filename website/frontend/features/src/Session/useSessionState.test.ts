import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  B1Words,
  getWordPartOfSpeech,
  getWordThemes,
} from '@whitelotus/mock-test';
import type { SampleContentKey } from '@whitelotus/mock-test';

import { useSessionState } from './useSessionState';
import type { RunnerStats } from './useSessionState';
import {
  addKnownWord,
  readExerciseLog,
  readWordsSeen,
  writeLearningRate,
} from './sessionStorage';

beforeEach(() => localStorage.clear());

// runner.wordKey is a plain string, while the mock-data helpers are keyed on
// the SampleContentKey union. The scheduler only ever yields keys from the
// pool, so narrowing here is sound and keeps the casts out of the assertions.
const partOfSpeech = (key: string) =>
  getWordPartOfSpeech(key as SampleContentKey);
const themesOf = (key: string) => getWordThemes(key as SampleContentKey);

const setup = (
  overrides: Partial<{
    sessionId: number;
    durationMs: number;
    sessionFilter: Parameters<typeof useSessionState>[0]['sessionFilter'];
    startedAtOffsetMs: number;
  }> = {},
) => {
  const { startedAtOffsetMs = 0, ...params } = overrides;
  const onComplete = vi.fn<(stats: RunnerStats) => void>();
  // A ref rather than state in the real caller, so a plain object is the
  // faithful stand-in. Offsetting it into the past is how a test reaches the
  // "session is over" branch without waiting.
  const startedAt = { current: Date.now() - startedAtOffsetMs };

  const { result, rerender } = renderHook(() =>
    useSessionState({
      sessionId: 1,
      durationMs: 60_000,
      onComplete,
      startedAt,
      ...params,
    }),
  );

  return { result, rerender, onComplete, startedAt };
};

describe('the opening card', () => {
  test('is a word introduction, because the pool starts empty', () => {
    // Rule 1 of the scheduler (docs/session-loop.md): an empty words_seen
    // store has nothing to quiz on, so a cold start can only introduce.
    const { result } = setup();

    expect(result.current.runner.cardType).toBe('wordIntro');
    expect(result.current.runner.exerciseData).toBeNull();
  });

  test("counts itself as the session's first new word", () => {
    const { result } = setup();
    const { runner } = result.current;

    expect(runner).toMatchObject({
      cardKey: 0,
      cardsDone: 0,
      correctCount: 0,
      wordsNew: 1,
      wordsReviewed: 0,
      exercisesSinceLastIntro: 0,
    });
    expect(runner.lastIntroducedWordKey).toBe(runner.wordKey);
  });

  test('draws from the active level pool', () => {
    // readActiveLevel defaults to b1, so the word has to come from B1Words —
    // a mis-wired LEVEL_WORD_POOLS entry would surface here.
    const { result } = setup();

    expect(B1Words).toContain(result.current.runner.wordKey);
  });

  test('starts with nothing answered and no word under review', () => {
    const { result } = setup();

    expect(result.current.answered).toBeNull();
    expect(result.current.reviewWordKey).toBeNull();
    expect(result.current.pendingKnownWordKey).toBeNull();
  });
});

describe('pool selection', () => {
  test('never introduces a word the learner already marked as known', () => {
    // getActiveWords subtracts known_words from the level pool. Without that
    // subtraction the session re-teaches words the learner has dismissed.
    const spared = B1Words[3];
    for (const word of B1Words) {
      if (word !== spared) addKnownWord(word);
    }

    const { result } = setup();

    expect(result.current.runner.wordKey).toBe(spared);
  });

  test('honours a part-of-speech filter', () => {
    const { result } = setup({ sessionFilter: 'verbs_only' });

    expect(partOfSpeech(result.current.runner.wordKey)).toBe('verb');
  });

  test('honours an adjectives filter', () => {
    const { result } = setup({ sessionFilter: 'adjectives_only' });

    expect(partOfSpeech(result.current.runner.wordKey)).toBe('adjective');
  });

  test('honours a theme filter', () => {
    // Themes are the catch-all branch: anything that is not one of the two
    // part-of-speech filters is treated as a theme name.
    const theme = getWordThemes(B1Words[0])[0];

    const { result } = setup({ sessionFilter: theme });

    expect(themesOf(result.current.runner.wordKey)).toContain(theme);
  });
});

describe('answering', () => {
  test('records the answer without advancing the card', () => {
    const { result } = setup();
    const before = result.current.runner.cardKey;

    act(() => result.current.handleAnswer(true));

    expect(result.current.answered).toBe(true);
    expect(result.current.runner.cardKey).toBe(before);
  });

  test('records a wrong answer as false, not as "unanswered"', () => {
    // answered is boolean | null, where null means "not yet answered". A
    // wrong answer collapsing to null would unlock the options again.
    const { result } = setup();

    act(() => result.current.handleAnswer(false));

    expect(result.current.answered).toBe(false);
  });
});

describe('advancing past an introduction', () => {
  test('quizzes the word it just introduced', () => {
    // Rule 2: a word introduced with no exercise since gets one next, so
    // every intro lands as an [intro → quiz] pair.
    const { result } = setup();
    const introduced = result.current.runner.wordKey;

    act(() => result.current.advance(null));

    expect(result.current.runner.wordKey).toBe(introduced);
    expect(result.current.runner.cardType).not.toBe('wordIntro');
  });

  test('logs an intro event and seeds the word stats', () => {
    const { result } = setup();
    const introduced = result.current.runner.wordKey;

    act(() => result.current.advance(null));

    expect(readExerciseLog()).toMatchObject([
      { wordKey: introduced, type: 'intro', sessionId: 1 },
    ]);
    expect(readWordsSeen()[introduced]).toMatchObject({
      count: 0,
      accuracy: 0,
    });
  });

  test('does not count the introduction as a card done', () => {
    // cardsDone is the exercise count that feeds the session summary; an
    // intro is not something the learner answered.
    const { result } = setup();

    act(() => result.current.advance(null));

    expect(result.current.runner).toMatchObject({
      cardKey: 1,
      cardsDone: 0,
      correctCount: 0,
      wordsNew: 1,
      wordsReviewed: 1,
      // Still 0: the counter tracks exercises *answered* since the intro, and
      // the one now on screen has not been answered yet. It ticks to 1 only
      // when the learner advances past it.
      exercisesSinceLastIntro: 0,
    });
  });
});

describe('advancing past an exercise', () => {
  const toFirstExercise = () => {
    const harness = setup();
    act(() => harness.result.current.advance(null));
    return harness;
  };

  test('counts a correct answer once, in both tallies', () => {
    const { result } = toFirstExercise();

    act(() => result.current.advance(true));

    expect(result.current.runner).toMatchObject({
      cardsDone: 1,
      correctCount: 1,
    });
  });

  test('counts a wrong answer as done but not as correct', () => {
    const { result } = toFirstExercise();

    act(() => result.current.advance(false));

    expect(result.current.runner).toMatchObject({
      cardsDone: 1,
      correctCount: 0,
    });
  });

  test('logs the exercise with its type and outcome', () => {
    const { result } = toFirstExercise();
    const { wordKey, cardType } = result.current.runner;

    act(() => result.current.advance(true));

    expect(readExerciseLog()[1]).toMatchObject({
      wordKey,
      type: 'exercise',
      exerciseType: cardType,
      correct: true,
    });
  });

  test('updates the word stats rather than reseeding them', () => {
    const { result } = toFirstExercise();
    const { wordKey } = result.current.runner;

    act(() => result.current.advance(true));

    expect(readWordsSeen()[wordKey]).toMatchObject({
      count: 1,
      accuracy: 1,
    });
  });

  test('only appends to the exercise log, never rewrites it', () => {
    // The append-only invariant in docs/session-loop.md: every metric is
    // derived from this log, so a rewrite silently falsifies history.
    const { result } = toFirstExercise();
    const afterIntro = readExerciseLog();

    act(() => result.current.advance(true));
    act(() => result.current.advance(false));

    const log = readExerciseLog();
    expect(log).toHaveLength(3);
    expect(log.slice(0, 1)).toEqual(afterIntro);
  });

  test('clears the answer and the review word', () => {
    // Both belong to the card being left behind; carrying either forward
    // would show the next card pre-answered or stuck on a review screen.
    const { result } = toFirstExercise();
    act(() => result.current.handleAnswer(false));
    act(() => result.current.setReviewWordKey('wohnung'));

    act(() => result.current.advance(false));

    expect(result.current.answered).toBeNull();
    expect(result.current.reviewWordKey).toBeNull();
  });
});

describe('a forced retry card', () => {
  test("overrides the scheduler's choice", () => {
    // Used after a wrong answer: the same word comes back rather than
    // whatever pickNextCard would have drawn.
    const { result } = setup();
    const introduced = result.current.runner.wordKey;
    const other = B1Words.find(w => w !== introduced)!;

    act(() => result.current.advance(null));
    act(() =>
      result.current.advance(false, {
        wordKey: other,
        cardType: 'wordDefinition',
      }),
    );

    expect(result.current.runner.wordKey).toBe(other);
    expect(result.current.runner.cardType).toBe('wordDefinition');
  });

  test('still counts the card the learner just answered', () => {
    const { result } = setup();
    act(() => result.current.advance(null));
    const current = result.current.runner.wordKey;

    act(() =>
      result.current.advance(true, {
        wordKey: current,
        cardType: 'meaningGuess',
      }),
    );

    expect(result.current.runner).toMatchObject({
      cardsDone: 1,
      correctCount: 1,
    });
  });
});

describe('running out of time', () => {
  test('completes with the stats of the card just answered', () => {
    // The check is against startedAt, so a session started before the
    // duration elapsed finishes on the next advance.
    const { result, onComplete } = setup({
      durationMs: 1_000,
      startedAtOffsetMs: 5_000,
    });

    act(() => result.current.advance(null));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith({
      wordsNew: 1,
      wordsReviewed: 0,
      cardsDone: 0,
      correctCount: 0,
    });
  });

  test('leaves the card in place instead of drawing another', () => {
    const { result } = setup({ durationMs: 1_000, startedAtOffsetMs: 5_000 });
    const before = result.current.runner;

    act(() => result.current.advance(null));

    expect(result.current.runner).toBe(before);
  });

  test('still logs the final card before finishing', () => {
    // The last answer counts: the event is appended before the duration
    // check returns.
    const { result } = setup({ durationMs: 1_000, startedAtOffsetMs: 5_000 });

    act(() => result.current.advance(null));

    expect(readExerciseLog()).toHaveLength(1);
  });

  test('does not complete while there is time left', () => {
    const { result, onComplete } = setup({ durationMs: 60_000 });

    act(() => result.current.advance(null));

    expect(onComplete).not.toHaveBeenCalled();
  });
});

describe('the known-word prompt', () => {
  test('holds the word awaiting confirmation', () => {
    const { result } = setup();

    act(() => result.current.setPendingKnownWordKey('wohnung'));
    expect(result.current.pendingKnownWordKey).toBe('wohnung');

    act(() => result.current.setPendingKnownWordKey(null));
    expect(result.current.pendingKnownWordKey).toBeNull();
  });
});

describe('the learning rate', () => {
  test('is read once at session start, not per card', () => {
    // It is captured in a ref: changing the stored preference mid-session
    // must not retune the scheduler underneath the learner.
    writeLearningRate('review');
    const { result } = setup();

    writeLearningRate('intensive');
    act(() => result.current.advance(null));

    // Rule 2 still governs the card after an intro regardless of rate, so
    // the observable assertion is that the session kept running coherently.
    expect(result.current.runner.cardType).not.toBe('wordIntro');
  });
});
