import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readActiveLevel, writeActiveLevel } from '@whitelotus/front-features';

import { LevelSection } from './LevelSection';

afterEach(cleanup);

// The section reads and writes the level through sessionStorage directly, not
// through the adapter, so the real store is what has to be reset.
beforeEach(() => localStorage.clear());

// Confirming a level switch reloads the page, which jsdom does not implement
// and would otherwise log as an unhandled navigation.
const reload = vi.fn();
beforeEach(() => {
  reload.mockClear();
  vi.stubGlobal('location', { ...window.location, reload });
});
afterEach(() => vi.unstubAllGlobals());

const levelCard = (label: string) =>
  screen.getByText(label).closest('button, [role="button"]') ??
  screen.getByText(label).parentElement!;

describe('the level options', () => {
  it('offers all four CEFR levels the app ships', () => {
    render(<LevelSection />);

    for (const label of ['A1', 'A2', 'B1', 'B2']) {
      expect(screen.getByText(label)).toBeDefined();
    }
  });

  it('describes each one', () => {
    render(<LevelSection />);

    expect(screen.getByText('Getting started')).toBeDefined();
    expect(screen.getByText('Everyday basics')).toBeDefined();
    expect(screen.getByText('Confident speaker')).toBeDefined();
    expect(screen.getByText('Advanced fluency')).toBeDefined();
  });
});

describe('selecting a level', () => {
  it('asks for confirmation before switching', () => {
    // Switching reloads the page, so it is not something to do on a stray tap.
    render(<LevelSection />);

    fireEvent.click(levelCard('A2'));

    expect(screen.getByText(/Switch to A2\?/)).toBeDefined();
  });

  it('names both the old and the new level in the prompt', () => {
    // The reassurance is the point: the learner needs to know the level they
    // are leaving keeps its progress.
    render(<LevelSection />);

    fireEvent.click(levelCard('A1'));

    expect(screen.getByText(/Switch to A1\?/)).toBeDefined();
    expect(
      screen.getByText(/Your B1 progress is saved separately/),
    ).toBeDefined();
  });

  it('does not prompt when the level is already active', () => {
    // b1 is the default, so tapping it is a no-op rather than a confirmation.
    render(<LevelSection />);

    fireEvent.click(levelCard('B1'));

    expect(screen.queryByText(/Switch to/)).toBeNull();
  });

  it('does not write anything until the switch is confirmed', () => {
    render(<LevelSection />);

    fireEvent.click(levelCard('A2'));

    expect(readActiveLevel()).toBe('b1');
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('confirming', () => {
  it('writes the new level and reloads', () => {
    // The reload is what makes every level-scoped read pick up the new level;
    // without it half the UI would still show B1 data.
    render(<LevelSection />);
    fireEvent.click(levelCard('A2'));

    fireEvent.click(screen.getByRole('button', { name: 'Switch' }));

    expect(readActiveLevel()).toBe('a2');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('starts from the stored level, not always from B1', () => {
    writeActiveLevel('a1');

    render(<LevelSection />);
    fireEvent.click(levelCard('B2'));

    expect(
      screen.getByText(/Your A1 progress is saved separately/),
    ).toBeDefined();
  });
});

describe('cancelling', () => {
  it('dismisses the prompt and changes nothing', () => {
    render(<LevelSection />);
    fireEvent.click(levelCard('A2'));

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText(/Switch to/)).toBeNull();
    expect(readActiveLevel()).toBe('b1');
    expect(reload).not.toHaveBeenCalled();
  });

  it('allows a different level to be chosen afterwards', () => {
    render(<LevelSection />);
    fireEvent.click(levelCard('A2'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(levelCard('B2'));

    expect(screen.getByText(/Switch to B2\?/)).toBeDefined();
  });
});
