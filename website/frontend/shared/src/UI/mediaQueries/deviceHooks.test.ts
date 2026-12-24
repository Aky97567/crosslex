import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsMobile } from './useIsMobile';
import { useIsTablet } from './useIsTablet';
import { useIsMobileTouchDevice } from './useIsMobileTouchDevice';

afterEach(() => vi.unstubAllGlobals());

/**
 * jsdom implements no matchMedia, which react-use's useMedia needs. The stub
 * answers from a predicate over the query string, which is also what lets a
 * test say "narrow but not coarse-pointered" — the distinction the three
 * hooks exist to draw.
 */
const stubMatchMedia = (matches: (query: string) => boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
};

describe('useIsMobile', () => {
  it('is true below the md breakpoint', () => {
    stubMatchMedia(q => q.includes('768'));

    expect(renderHook(() => useIsMobile()).result.current).toBe(true);
  });

  it('is false above it', () => {
    stubMatchMedia(() => false);

    expect(renderHook(() => useIsMobile()).result.current).toBe(false);
  });
});

describe('useIsMobileTouchDevice', () => {
  it('needs both a narrow screen and a coarse pointer', () => {
    // A narrow desktop window is not a phone; the pointer type is what
    // separates them.
    stubMatchMedia(q => q.includes('768') && q.includes('coarse'));

    expect(renderHook(() => useIsMobileTouchDevice()).result.current).toBe(
      true,
    );
  });

  it('is false on a narrow window with a fine pointer', () => {
    stubMatchMedia(q => q.includes('768') && !q.includes('coarse'));

    expect(renderHook(() => useIsMobileTouchDevice()).result.current).toBe(
      false,
    );
  });
});

describe('useIsTablet', () => {
  it('is true between the md and lg breakpoints', () => {
    // Under lg but not under md — the band phones fall outside of.
    stubMatchMedia(q => q.includes('992'));

    expect(renderHook(() => useIsTablet()).result.current).toBe(true);
  });

  it('is false on a phone, which is under both breakpoints', () => {
    // This is the exclusion that makes the hook more than a width check: a
    // phone matches the lg query too.
    stubMatchMedia(q => q.includes('992') || q.includes('768'));

    expect(renderHook(() => useIsTablet()).result.current).toBe(false);
  });

  it('is false on a desktop, which is under neither', () => {
    stubMatchMedia(() => false);

    expect(renderHook(() => useIsTablet()).result.current).toBe(false);
  });
});
