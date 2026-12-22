import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppNav } from './AppNav';

afterEach(cleanup);

const renderNav = () => {
  const handlers = {
    onBellClick: vi.fn(),
    onGearClick: vi.fn(),
    onPaletteClick: vi.fn(),
    onBadgesClick: vi.fn(),
  };
  render(<AppNav {...handlers} />);
  return handlers;
};

describe('the bar', () => {
  it('shows the product name', () => {
    renderNav();

    expect(screen.getByText('Crosslex')).toBeDefined();
  });

  it('names every icon button, since all four are bare SVGs', () => {
    // Without the aria-labels each of these reads as an unnamed button.
    renderNav();

    for (const name of ['Badges', 'Notifications', 'Theme', 'Settings']) {
      expect(screen.getByRole('button', { name })).toBeDefined();
    }
  });

  it('offers exactly those four actions', () => {
    renderNav();

    expect(screen.getAllByRole('button')).toHaveLength(4);
  });
});

describe('each button calls its own handler', () => {
  // Four icons wired to four callbacks in the same shape is exactly where a
  // copy-paste crosses two of them, and the UI gives no hint which opened.
  it.each([
    ['Badges', 'onBadgesClick'],
    ['Notifications', 'onBellClick'],
    ['Theme', 'onPaletteClick'],
    ['Settings', 'onGearClick'],
  ] as const)('%s calls %s and nothing else', (label, expected) => {
    const handlers = renderNav();

    fireEvent.click(screen.getByRole('button', { name: label }));

    for (const [key, fn] of Object.entries(handlers)) {
      if (key === expected) expect(fn).toHaveBeenCalledTimes(1);
      else expect(fn).not.toHaveBeenCalled();
    }
  });
});
