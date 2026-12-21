import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useInactivityTimer } from './useInactivityTimer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('firing', () => {
  test('calls back once the timeout elapses', () => {
    const onTimeout = vi.fn();
    renderHook(() => useInactivityTimer(5_000, onTimeout));

    act(() => void vi.advanceTimersByTime(5_000));

    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  test('does not call back early', () => {
    const onTimeout = vi.fn();
    renderHook(() => useInactivityTimer(5_000, onTimeout));

    act(() => void vi.advanceTimersByTime(4_999));

    expect(onTimeout).not.toHaveBeenCalled();
  });

  test('fires only once — it is a timeout, not an interval', () => {
    const onTimeout = vi.fn();
    renderHook(() => useInactivityTimer(1_000, onTimeout));

    act(() => void vi.advanceTimersByTime(10_000));

    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  test('starts counting on mount without waiting for activity', () => {
    const onTimeout = vi.fn();
    renderHook(() => useInactivityTimer(1_000, onTimeout));

    act(() => void vi.advanceTimersByTime(1_000));

    expect(onTimeout).toHaveBeenCalled();
  });
});

describe('resetting', () => {
  test('pushes the deadline back out', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useInactivityTimer(5_000, onTimeout));

    act(() => void vi.advanceTimersByTime(4_000));
    act(() => result.current.resetInactivityTimer());
    act(() => void vi.advanceTimersByTime(4_000));

    expect(onTimeout).not.toHaveBeenCalled();
  });

  test('still fires a full timeout after the reset', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useInactivityTimer(5_000, onTimeout));

    act(() => void vi.advanceTimersByTime(4_000));
    act(() => result.current.resetInactivityTimer());
    act(() => void vi.advanceTimersByTime(5_000));

    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  test('clears the previous timer rather than stacking another', () => {
    // Without the clearTimeout, every reset would leave its predecessor
    // running and the callback would fire once per reset.
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useInactivityTimer(1_000, onTimeout));

    act(() => result.current.resetInactivityTimer());
    act(() => result.current.resetInactivityTimer());
    act(() => void vi.advanceTimersByTime(5_000));

    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
});

describe('the callback it uses', () => {
  test('is the latest one, not the one captured on mount', () => {
    // The ref assignment on every render is what makes this work; without it
    // a re-rendered parent's new handler would be ignored.
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ cb }) => useInactivityTimer(5_000, cb), {
      initialProps: { cb: first },
    });

    rerender({ cb: second });
    act(() => void vi.advanceTimersByTime(5_000));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  test('swapping it does not restart the countdown', () => {
    // The effect depends on resetInactivityTimer, which depends only on
    // timeoutMs — so a new callback must not give the user a fresh timeout.
    const onTimeout = vi.fn();
    const { rerender } = renderHook(({ cb }) => useInactivityTimer(5_000, cb), {
      initialProps: { cb: vi.fn() },
    });

    act(() => void vi.advanceTimersByTime(4_000));
    rerender({ cb: onTimeout });
    act(() => void vi.advanceTimersByTime(1_000));

    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
});

describe('a changed timeout', () => {
  test('restarts the countdown at the new length', () => {
    const onTimeout = vi.fn();
    const { rerender } = renderHook(
      ({ ms }) => useInactivityTimer(ms, onTimeout),
      { initialProps: { ms: 5_000 } },
    );

    act(() => void vi.advanceTimersByTime(4_000));
    rerender({ ms: 10_000 });
    act(() => void vi.advanceTimersByTime(9_999));
    expect(onTimeout).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(1));
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
});

describe('teardown', () => {
  test('cancels a pending timeout on unmount', () => {
    // Otherwise the session would time out after the learner had already
    // left the screen.
    const onTimeout = vi.fn();
    const { unmount } = renderHook(() => useInactivityTimer(5_000, onTimeout));

    unmount();
    act(() => void vi.advanceTimersByTime(10_000));

    expect(onTimeout).not.toHaveBeenCalled();
  });
});
