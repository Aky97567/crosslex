import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReturningUserCard } from './ReturningUserCard';
import type { ChangelogEntry } from './changelog';

afterEach(cleanup);
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const entry = (changes: string[] = ['Added X', 'Fixed Y']): ChangelogEntry => ({
  newUser: { heading: 'Welcome', body: 'Body', cta: "Let's go →" },
  returningUser: {
    heading: "You're back — something's new",
    body: 'Here is what changed.',
    changes,
  },
});

const renderCard = (changes?: string[]) => {
  const onDismiss = vi.fn();
  render(
    <ReturningUserCard
      entry={entry(changes)}
      buildId="alpha-test-build"
      onDismiss={onDismiss}
    />,
  );
  return { onDismiss };
};

describe('what it shows', () => {
  it('announces the new build with the changelog copy', () => {
    renderCard();

    expect(screen.getByText("You're back — something's new")).toBeDefined();
    expect(screen.getByText('Here is what changed.')).toBeDefined();
  });

  it('lists each change as its own item', () => {
    renderCard(['Added X', 'Fixed Y', 'Removed Z']);

    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual([
      'Added X',
      'Fixed Y',
      'Removed Z',
    ]);
  });

  it('omits the list entirely when a build has no itemised changes', () => {
    // An empty <ul> would still render its bullet spacing, so the guard is
    // visible, not just tidy.
    renderCard([]);

    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('Here is what changed.')).toBeDefined();
  });
});

describe('dismissing', () => {
  it('records the build as seen so it does not come back', () => {
    // Writing the build id is the entire mechanism that stops the card
    // reappearing on the next load.
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(localStorage.getItem('crosslex:seen_build')).toBe(
      'alpha-test-build',
    );
  });

  it('tells the parent it was dismissed', () => {
    const { onDismiss } = renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('still dismisses when the write fails', () => {
    // Private mode throws on setItem. The card reappearing next load is
    // acceptable; refusing to close is not.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { onDismiss } = renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
