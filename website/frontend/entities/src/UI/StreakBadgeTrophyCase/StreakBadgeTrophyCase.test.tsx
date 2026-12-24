import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BADGES } from '@whitelotus/front-shared';

import { StreakBadgeTrophyCase } from './StreakBadgeTrophyCase';

afterEach(cleanup);

const toggle = () => screen.getByRole('button');

describe('StreakBadgeTrophyCase', () => {
  it('starts collapsed', () => {
    // It sits under the dashboard stats; expanded by default it would push
    // the start form off the screen.
    render(<StreakBadgeTrophyCase earnedBadges={[]} />);

    expect(screen.queryByText(BADGES[0].name)).toBeNull();
    expect(toggle().textContent).toContain('▾');
  });

  it('counts the earned badges in its own label', () => {
    render(<StreakBadgeTrophyCase earnedBadges={[BADGES[0], BADGES[1]]} />);

    expect(screen.getByText(/\(2 earned\)/)).toBeTruthy();
  });

  it('omits the count when none are earned', () => {
    // "(0 earned)" reads as a reproach rather than information.
    render(<StreakBadgeTrophyCase earnedBadges={[]} />);

    expect(screen.queryByText(/earned/)).toBeNull();
  });

  it('shows every badge once expanded, earned or not', () => {
    // The unearned ones are the point: they are what the learner is working
    // towards.
    render(<StreakBadgeTrophyCase earnedBadges={[BADGES[0]]} />);

    fireEvent.click(toggle());

    for (const badge of BADGES) {
      expect(screen.getAllByText(badge.name).length).toBeGreaterThan(0);
    }
  });

  it('dims the badges that have not been earned yet', () => {
    // Showing all of them only works if the earned ones are visibly distinct;
    // otherwise the case says nothing about progress. BadgeIcon carries that
    // distinction as opacity.
    render(<StreakBadgeTrophyCase earnedBadges={[BADGES[0]]} />);

    fireEvent.click(toggle());

    const cell = (name: string) =>
      screen.getByText(name).parentElement?.className ?? '';

    expect(cell(BADGES[0].name)).toContain('opacity-100');
    expect(cell(BADGES[1].name)).toContain('opacity-30');
  });

  it('collapses again on a second tap', () => {
    render(<StreakBadgeTrophyCase earnedBadges={[]} />);
    fireEvent.click(toggle());

    fireEvent.click(toggle());

    expect(screen.queryByText(BADGES[0].name)).toBeNull();
  });

  it('flips its chevron to match', () => {
    render(<StreakBadgeTrophyCase earnedBadges={[]} />);

    fireEvent.click(toggle());

    expect(toggle().textContent).toContain('▴');
  });
});
