import { describe, expect, it } from 'vitest';

import { BADGES, getEarnedBadges, getNewlyEarnedBadge } from './badges';

describe('the badge ladder', () => {
  it('climbs in day order', () => {
    // getNewlyEarnedBadge takes the first match, so an out-of-order list
    // would hand back the wrong badge.
    const days = BADGES.map(b => b.days);

    expect([...days].sort((a, b) => a - b)).toEqual(days);
  });

  it('gives every badge a name and a line of flavour', () => {
    for (const badge of BADGES) {
      expect(badge.name.length).toBeGreaterThan(0);
      expect(badge.flavourText.length).toBeGreaterThan(0);
    }
  });
});

describe('getEarnedBadges', () => {
  it('returns nothing before the first threshold', () => {
    expect(getEarnedBadges(0)).toEqual([]);
    expect(getEarnedBadges(2)).toEqual([]);
  });

  it('includes a badge on the day it is reached', () => {
    // Inclusive: a three-day streak has earned the three-day badge.
    expect(getEarnedBadges(3).map(b => b.days)).toEqual([3]);
  });

  it('accumulates every badge up to the best streak', () => {
    expect(getEarnedBadges(14).map(b => b.days)).toEqual([3, 7, 14]);
  });

  it('is driven by the best count, not the current one', () => {
    // The caller passes bestCount; a lapse does not take badges away.
    expect(getEarnedBadges(30).length).toBeGreaterThan(
      getEarnedBadges(7).length,
    );
  });
});

describe('getNewlyEarnedBadge', () => {
  it('reports the badge just crossed', () => {
    expect(getNewlyEarnedBadge(2, 3)?.days).toBe(3);
  });

  it('reports nothing when no threshold was crossed', () => {
    expect(getNewlyEarnedBadge(3, 4)).toBeUndefined();
  });

  it('reports nothing for a streak that is still below the first badge', () => {
    expect(getNewlyEarnedBadge(0, 2)).toBeUndefined();
  });

  it('does not re-award a badge already held', () => {
    // prevBest is exclusive, so a streak that merely ties its best earns
    // nothing new.
    expect(getNewlyEarnedBadge(7, 7)).toBeUndefined();
  });

  it('reports the lowest of several crossed at once', () => {
    // A long gap in usage can jump more than one threshold; the learner is
    // shown the first, and the rest are in their trophy case.
    expect(getNewlyEarnedBadge(2, 30)?.days).toBe(3);
  });
});
