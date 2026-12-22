import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { FlameAnimationSvg, SVG_FLAME_FILES } from './FlameAnimationSvg';

afterEach(cleanup);

// Nothing in the app renders this component — its only consumer is its own
// Storybook story. It is the static alternative to the Lottie flame in
// StreakMoment, kept for comparison. Covered here so it does not sit as a
// permanent hole, not because the app depends on it.

describe('the flame image', () => {
  it('points at the SVG for the given variant', () => {
    render(<FlameAnimationSvg file={SVG_FLAME_FILES[0]} />);

    expect(screen.getByRole('presentation').getAttribute('src')).toBe(
      `/lottie/flame/${SVG_FLAME_FILES[0]}.svg`,
    );
  });

  it('is decorative, so it carries an empty alt', () => {
    // A filename read aloud tells a screen-reader user nothing; the streak
    // count beside it is the actual content.
    render(<FlameAnimationSvg file={SVG_FLAME_FILES[1]} />);

    expect(screen.getByRole('presentation').getAttribute('alt')).toBe('');
  });

  it('passes a className through for sizing', () => {
    render(
      <FlameAnimationSvg file={SVG_FLAME_FILES[2]} className="size-[160px]" />,
    );

    expect(screen.getByRole('presentation').className).toBe('size-[160px]');
  });

  it('ships five variants, matching the Lottie set', () => {
    // StreakMoment picks at random from five JSON flames; the SVG set mirrors
    // them one for one, by the same ids.
    expect(SVG_FLAME_FILES).toHaveLength(5);
  });
});
