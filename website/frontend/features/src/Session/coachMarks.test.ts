import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  hasSeenCoachMark,
  markCoachMarkSeen,
  useCoachMark,
} from './coachMarks';

const STORAGE_KEY = 'crosslex:coach_marks';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('recording that a mark was seen', () => {
  test('stores it as a JSON array', () => {
    // The shape matters: readSeenMarks only accepts an array, so writing a
    // bare string or object here would read back as "nothing seen".
    markCoachMarkSeen('session-start');

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([
      'session-start',
    ]);
  });

  test('adds to the existing marks rather than replacing them', () => {
    markCoachMarkSeen('one');
    markCoachMarkSeen('two');

    expect(hasSeenCoachMark('one')).toBe(true);
    expect(hasSeenCoachMark('two')).toBe(true);
  });

  test('is idempotent — a Set, so no duplicates build up', () => {
    markCoachMarkSeen('one');
    markCoachMarkSeen('one');

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(['one']);
  });
});

describe('reading whether a mark was seen', () => {
  test('is false for a mark that was never recorded', () => {
    expect(hasSeenCoachMark('never-shown')).toBe(false);
  });

  test('is false when storage holds nothing at all', () => {
    expect(hasSeenCoachMark('anything')).toBe(false);
  });

  test('treats malformed JSON as nothing seen', () => {
    // A coach mark shown twice is a small annoyance; a crash on boot is not,
    // so the parse is deliberately swallowed.
    localStorage.setItem(STORAGE_KEY, '{not json');

    expect(hasSeenCoachMark('one')).toBe(false);
  });

  test('ignores valid JSON of the wrong shape', () => {
    localStorage.setItem(STORAGE_KEY, '{"one":true}');

    expect(hasSeenCoachMark('one')).toBe(false);
  });

  test('does not read a bare JSON string as a set of its characters', () => {
    // This is the case the Array.isArray guard genuinely earns: a string is
    // iterable, so new Set('one') would be {'o','n','e'} and every one-letter
    // mark would read as already seen. An object or a number throws inside
    // Set and is swallowed anyway -- a string does not.
    localStorage.setItem(STORAGE_KEY, '"one"');

    expect(hasSeenCoachMark('o')).toBe(false);
    expect(hasSeenCoachMark('one')).toBe(false);
  });

  test('survives storage being unavailable', () => {
    // Safari private mode and similar: getItem itself throws.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(hasSeenCoachMark('one')).toBe(false);
  });

  test('swallows a failed write too', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    expect(() => markCoachMarkSeen('one')).not.toThrow();
  });
});

describe('the hook', () => {
  test('starts undismissed for an unseen mark', () => {
    const { result } = renderHook(() => useCoachMark('session-start'));

    expect(result.current.hasBeenDismissed).toBe(false);
  });

  test('starts dismissed for a mark already seen', () => {
    // Read once in a lazy initialiser, which is what stops the mark
    // reappearing for a returning user.
    markCoachMarkSeen('session-start');

    const { result } = renderHook(() => useCoachMark('session-start'));

    expect(result.current.hasBeenDismissed).toBe(true);
  });

  test('dismissing updates both the component and storage', () => {
    const { result } = renderHook(() => useCoachMark('session-start'));

    act(() => result.current.dismiss());

    expect(result.current.hasBeenDismissed).toBe(true);
    expect(hasSeenCoachMark('session-start')).toBe(true);
  });

  test('tracks each mark independently', () => {
    const { result } = renderHook(() => useCoachMark('first'));

    act(() => result.current.dismiss());

    expect(hasSeenCoachMark('second')).toBe(false);
  });
});
