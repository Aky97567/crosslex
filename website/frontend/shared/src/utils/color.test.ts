import { describe, expect, it } from 'vitest';

import { adjustColorShade, expandHex, hexToRgba } from './color';

describe('expandHex', () => {
  it('expands a three-digit hex to six', () => {
    expect(expandHex('#abc')).toBe('#aabbcc');
  });

  it('expands without a leading hash too', () => {
    // The regex strips an optional '#', so both spellings have to work —
    // callers pass palette values from two different places.
    expect(expandHex('abc')).toBe('#aabbcc');
  });

  it('leaves a six-digit hex alone', () => {
    expect(expandHex('#007bff')).toBe('#007bff');
  });

  it('returns anything else untouched rather than throwing', () => {
    // Not a validator: a malformed value passes straight through, and the
    // callers below turn it into NaN channels instead of an exception.
    expect(expandHex('nonsense')).toBe('nonsense');
  });
});

describe('adjustColorShade', () => {
  it('returns the colour unchanged at factor 0', () => {
    expect(adjustColorShade('#007bff', 0)).toBe('rgb(0, 123, 255)');
  });

  it('darkens towards black as the factor rises', () => {
    // factor 1 subtracts the whole channel: r + 1 * -r === 0.
    expect(adjustColorShade('#007bff', 1)).toBe('rgb(0, 0, 0)');
  });

  it('darkens proportionally at a half factor', () => {
    expect(adjustColorShade('#007bff', 0.5)).toBe('rgb(0, 62, 128)');
  });

  it('brightens past the original on a negative factor', () => {
    // SimilarWords only ever passes non-negative factors, but nothing in the
    // function constrains the sign, and a negative one does the inverse
    // rather than clamping.
    expect(adjustColorShade('#101010', -1)).toBe('rgb(32, 32, 32)');
  });

  it('accepts a shorthand hex', () => {
    expect(adjustColorShade('#ccc', 0)).toBe('rgb(204, 204, 204)');
  });

  it('rounds rather than truncating', () => {
    // #010101 at 0.5 is 0.5 per channel; truncation would give 0, rounding
    // gives 1. Worth pinning because it is the difference between a visible
    // shade step and a flat black.
    expect(adjustColorShade('#010101', 0.5)).toBe('rgb(1, 1, 1)');
  });
});

describe('hexToRgba', () => {
  it('converts a six-digit hex with an alpha', () => {
    expect(hexToRgba('#007bff', 0.5)).toBe('rgba(0, 123, 255, 0.5)');
  });

  it('handles pure white and black', () => {
    expect(hexToRgba('#ffffff', 1)).toBe('rgba(255, 255, 255, 1)');
    expect(hexToRgba('#000000', 1)).toBe('rgba(0, 0, 0, 1)');
  });

  it('accepts a shorthand hex', () => {
    expect(hexToRgba('#abc', 0.25)).toBe('rgba(170, 187, 204, 0.25)');
  });

  it('passes an alpha of 0 through rather than treating it as missing', () => {
    expect(hexToRgba('#007bff', 0)).toBe('rgba(0, 123, 255, 0)');
  });
});
