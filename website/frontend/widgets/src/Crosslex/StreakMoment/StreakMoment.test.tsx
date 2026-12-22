import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Badge } from '@whitelotus/front-features';

import { FLAME_FILES, StreakMoment } from './StreakMoment';

// lottie-web reaches for a 2D canvas context when it loads, and jsdom returns
// null for that, so importing the real player fails before any test runs.
// The stub keeps the component's own behaviour under test: when it fetches,
// whether it renders the player at all, and what animation data it passes.
vi.mock('lottie-react', () => ({
  default: ({ animationData }: { animationData: object }) => (
    <div
      data-testid="lottie"
      data-layers={String(
        (animationData as { layers?: unknown[] }).layers?.length,
      )}
    />
  ),
}));

afterEach(cleanup);

// The flame is a Lottie animation fetched at runtime. Rejecting keeps the
// component on its "no data yet" path, which renders nothing for the flame —
// the tests that care about the animation stub a resolving fetch instead.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});
afterEach(() => vi.unstubAllGlobals());

const badge: Badge = {
  days: 7,
  name: 'One week',
  flavourText: 'Seven days in a row.',
};

const renderMoment = (
  props: { streakCount?: number; newBadge?: Badge } = {},
) => {
  const onContinue = vi.fn();
  const view = render(
    <StreakMoment
      streakCount={props.streakCount ?? 3}
      newBadge={props.newBadge}
      onContinue={onContinue}
      flameVariant={FLAME_FILES[0]}
    />,
  );
  return { ...view, onContinue };
};

describe('the streak screen', () => {
  it('leads with the streak count', () => {
    renderMoment({ streakCount: 12 });

    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getByText('day streak')).toBeDefined();
  });

  it('congratulates a brand-new streak differently', () => {
    // "Keep showing up tomorrow" makes no sense on day one, when there is no
    // streak to keep yet.
    renderMoment({ streakCount: 1 });

    expect(screen.getByText('You started a streak.')).toBeDefined();
  });

  it('encourages continuing an established streak', () => {
    renderMoment({ streakCount: 4 });

    expect(screen.getByText('Keep showing up tomorrow.')).toBeDefined();
  });
});

describe('with no badge earned', () => {
  it('offers a single Continue', () => {
    renderMoment();

    expect(screen.getByRole('button', { name: 'Continue →' })).toBeDefined();
  });

  it('returns to the app directly', () => {
    const { onContinue } = renderMoment();

    fireEvent.click(screen.getByRole('button', { name: 'Continue →' }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});

describe('with a badge earned', () => {
  it('promises a second screen rather than finishing', () => {
    // The label is the only hint that something else is coming.
    renderMoment({ newBadge: badge });

    expect(screen.getByRole('button', { name: 'Next →' })).toBeDefined();
  });

  it('shows the badge instead of returning to the app', () => {
    const { onContinue } = renderMoment({ newBadge: badge });

    fireEvent.click(screen.getByRole('button', { name: 'Next →' }));

    expect(screen.getByText('Badge unlocked')).toBeDefined();
    // BadgeIcon labels itself with the badge name too, so the name appears
    // twice on this screen.
    expect(screen.getAllByText('One week').length).toBeGreaterThan(0);
    expect(screen.getByText('Seven days in a row.')).toBeDefined();
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('leaves the streak screen behind', () => {
    renderMoment({ newBadge: badge });

    fireEvent.click(screen.getByRole('button', { name: 'Next →' }));

    expect(screen.queryByText('day streak')).toBeNull();
  });

  it('returns to the app from the badge screen', () => {
    const { onContinue } = renderMoment({ newBadge: badge });
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }));

    fireEvent.click(screen.getByRole('button', { name: 'Continue →' }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});

describe('the flame animation', () => {
  it('renders nothing while the animation data is still loading', () => {
    // fetch is pending or failed here; the component must not render Lottie
    // with null data, which is what the early return guards.
    renderMoment();

    expect(screen.queryByTestId('lottie')).toBeNull();
  });

  it('renders the animation once the data arrives', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        json: () =>
          Promise.resolve({
            v: '5.5.7',
            fr: 30,
            ip: 0,
            op: 30,
            w: 100,
            h: 100,
            layers: [],
          }),
      }),
    );

    renderMoment();

    await waitFor(() => expect(screen.queryByTestId('lottie')).not.toBeNull());
    expect(screen.getByTestId('lottie').dataset.layers).toBe('0');
  });

  it('requests the variant it was given rather than a random one', () => {
    // flameVariant exists so a story or a test can pin the animation; the
    // random pick happens once on mount otherwise.
    renderMoment();

    expect(vi.mocked(fetch).mock.calls[0][0]).toContain(FLAME_FILES[0]);
  });

  it('picks one of the shipped flames when none is specified', () => {
    const onContinue = vi.fn();
    render(<StreakMoment streakCount={2} onContinue={onContinue} />);

    const url = String(vi.mocked(fetch).mock.calls[0][0]);
    expect(FLAME_FILES.some(f => url.includes(f))).toBe(true);
  });
});
