import { describe, expect, it } from 'vitest';

import { getBreakpoint, mq } from './mediaQueries';
import { breakpoints } from './breakpoints';

describe('mq', () => {
  it('builds a min-width query from a breakpoint name', () => {
    expect(mq('md')).toBe('@media (min-width: 768px)');
  });

  it('bounds an -only query at the next breakpoint, minus one pixel', () => {
    // Without the -1 the ranges would overlap at the boundary and both
    // queries would match at exactly 992px.
    expect(mq('md-only')).toBe(
      '@media (min-width: 768px) and (max-width: 991px)',
    );
  });

  it('leaves the largest -only query open-ended', () => {
    // xxl is last, so there is no next breakpoint to cap it.
    expect(mq('xxl-only')).toBe('@media (min-width: 1920px)');
  });

  it('falls back to an always-true query for an unknown breakpoint', () => {
    // The function's own comment calls this "failing gracefully": a typo
    // yields a query that always applies, so the styles still render rather
    // than silently vanishing.
    expect(mq('nonsense')).toBe('@media screen, print');
    expect(mq('nonsense-only')).toBe('@media screen, print');
  });

  it('ignores an unrecognised suffix instead of treating it as -only', () => {
    // Only the literal 'only' triggers the bounded form; anything else falls
    // through to the plain min-width query.
    expect(mq('md-ish')).toBe('@media (min-width: 768px)');
  });

  it('accepts overridden breakpoints', () => {
    const custom = [
      { name: 'tiny', width: 320 },
      { name: 'huge', width: 2560 },
    ];

    expect(mq('tiny', custom)).toBe('@media (min-width: 320px)');
    expect(mq('tiny-only', custom)).toBe(
      '@media (min-width: 320px) and (max-width: 2559px)',
    );
  });

  it('covers every shipped breakpoint', () => {
    // Guards against a breakpoint being added to the list but not resolvable
    // — the failure would be a silently always-true media query.
    for (const bp of breakpoints) {
      expect(mq(bp.name)).toBe(`@media (min-width: ${bp.width}px)`);
    }
  });
});

describe('getBreakpoint', () => {
  it('returns the width for a known name', () => {
    expect(getBreakpoint('lg')).toBe(992);
  });

  it('returns undefined for an unknown name', () => {
    // Not 0 — a caller doing `?? fallback` relies on undefined, and 0 would
    // read as a legitimate zero-width breakpoint.
    expect(getBreakpoint('nonsense')).toBeUndefined();
  });

  it('accepts overridden breakpoints', () => {
    expect(getBreakpoint('tiny', [{ name: 'tiny', width: 320 }])).toBe(320);
  });
});
