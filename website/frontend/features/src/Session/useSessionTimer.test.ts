import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useSessionTimer } from './useSessionTimer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('elapsed time', () => {
  test('starts at zero', () => {
    const { result } = renderHook(() => useSessionTimer(60_000));

    expect(result.current.elapsed).toBe(0);
    expect(result.current.progressPct).toBe(0);
  });

  test('ticks once a second, not on every frame', () => {
    const { result } = renderHook(() => useSessionTimer(60_000));

    act(() => void vi.advanceTimersByTime(999));
    expect(result.current.elapsed).toBe(0);

    act(() => void vi.advanceTimersByTime(1));
    expect(result.current.elapsed).toBe(1_000);
  });

  test('accumulates across several ticks', () => {
    const { result } = renderHook(() => useSessionTimer(60_000));

    act(() => void vi.advanceTimersByTime(5_000));

    expect(result.current.elapsed).toBe(5_000);
  });

  test('reports only whole ticks, not the part-second since the last one', () => {
    // elapsed updates on the interval, so the half second past the third tick
    // is not yet reflected. Worth pinning: the progress bar advances in
    // one-second steps by design, not continuously.
    const { result } = renderHook(() => useSessionTimer(60_000));

    act(() => void vi.advanceTimersByTime(3_500));

    expect(result.current.elapsed).toBe(3_000);
  });

  test('measures against the start rather than accumulating', () => {
    // If a tick were lost -- a backgrounded tab, a busy main thread -- an
    // accumulating counter would drift permanently behind. Reading the clock
    // each tick means the next one catches up to the true elapsed time.
    const { result } = renderHook(() => useSessionTimer(60_000));

    act(() => void vi.advanceTimersByTime(1_000));
    expect(result.current.elapsed).toBe(1_000);

    // Jump the clock as a suspended tab would, then let one tick land.
    act(() => {
      vi.setSystemTime(Date.now() + 9_000);
      vi.advanceTimersByTime(1_000);
    });

    // 11_000, not 2_000: the tick reports where the clock actually is.
    expect(result.current.elapsed).toBe(11_000);
  });
});

describe('progress', () => {
  test('is the fraction of the duration used', () => {
    const { result } = renderHook(() => useSessionTimer(10_000));

    act(() => void vi.advanceTimersByTime(2_000));

    expect(result.current.progressPct).toBe(20);
  });

  test('clamps at 100 rather than overrunning the bar', () => {
    // The timer keeps running past the duration; the progress bar must not.
    const { result } = renderHook(() => useSessionTimer(1_000));

    act(() => void vi.advanceTimersByTime(5_000));

    expect(result.current.elapsed).toBe(5_000);
    expect(result.current.progressPct).toBe(100);
  });

  test('reaches exactly 100 at the duration', () => {
    const { result } = renderHook(() => useSessionTimer(2_000));

    act(() => void vi.advanceTimersByTime(2_000));

    expect(result.current.progressPct).toBe(100);
  });
});

describe('the start timestamp', () => {
  test('is handed out so the caller can check completion against it', () => {
    // useSessionState takes this ref and compares Date.now() against it, so
    // both share one notion of when the session began.
    const { result } = renderHook(() => useSessionTimer(60_000));

    expect(typeof result.current.startedAt.current).toBe('number');
  });

  test('does not move as the session runs', () => {
    const { result } = renderHook(() => useSessionTimer(60_000));
    const started = result.current.startedAt.current;

    act(() => void vi.advanceTimersByTime(10_000));

    expect(result.current.startedAt.current).toBe(started);
  });
});

describe('teardown', () => {
  test('stops the interval when the session unmounts', () => {
    // Without the cleanup the interval would keep firing setState on an
    // unmounted component for as long as the tab lives.
    const clear = vi.spyOn(globalThis, 'clearInterval');
    const { unmount } = renderHook(() => useSessionTimer(60_000));

    unmount();

    expect(clear).toHaveBeenCalled();
  });
});
