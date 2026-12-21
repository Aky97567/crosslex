import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  PALETTES,
  PaletteSwitcher,
  getInitialPalette,
} from './PaletteSwitcher';

const STORAGE_KEY = 'crosslex-palette';

afterEach(cleanup);
beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-palette');
});

describe('the stored palette', () => {
  test('defaults to classic with nothing stored', () => {
    expect(getInitialPalette()).toBe('classic');
  });

  test('is returned when it is one this build still ships', () => {
    localStorage.setItem(STORAGE_KEY, 'iris');

    expect(getInitialPalette()).toBe('iris');
  });

  test('falls back to classic for a palette that no longer exists', () => {
    // Palettes have been renamed and removed before; a stale value must not
    // leave the app with an attribute nothing styles.
    localStorage.setItem(STORAGE_KEY, 'retired-palette');

    expect(getInitialPalette()).toBe('classic');
  });

  test('falls back to classic for an empty string', () => {
    localStorage.setItem(STORAGE_KEY, '');

    expect(getInitialPalette()).toBe('classic');
  });

  test('survives storage being unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(getInitialPalette()).toBe('classic');
  });
});

describe('the switcher', () => {
  test('offers every shipped palette', () => {
    // Guards against a palette being added to the theme but not to PALETTES,
    // which would leave it unreachable from the UI.
    render(<PaletteSwitcher active="classic" onChange={vi.fn()} />);

    expect(screen.getAllByRole('button')).toHaveLength(PALETTES.length);
    for (const palette of PALETTES) {
      expect(screen.getByRole('button', { name: palette })).toBeDefined();
    }
  });

  test('marks the active palette differently from the rest', () => {
    render(<PaletteSwitcher active="iris" onChange={vi.fn()} />);

    const active = screen.getByRole('button', { name: 'iris' });
    const other = screen.getByRole('button', { name: 'classic' });

    expect(active.className).toContain('bg-brand');
    expect(other.className).toContain('bg-bg-l2');
  });
});

describe('choosing a palette', () => {
  test('applies it to the document immediately', () => {
    // The attribute is what the CSS variables key off, so this is the actual
    // repaint — not just a state update.
    render(<PaletteSwitcher active="classic" onChange={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'pink' }));

    expect(document.documentElement.getAttribute('data-palette')).toBe('pink');
  });

  test('persists it for the next visit', () => {
    render(<PaletteSwitcher active="classic" onChange={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'sober' }));

    expect(localStorage.getItem(STORAGE_KEY)).toBe('sober');
    expect(getInitialPalette()).toBe('sober');
  });

  test('tells the parent which one was chosen', () => {
    const onChange = vi.fn();
    render(<PaletteSwitcher active="classic" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'dark' }));

    expect(onChange).toHaveBeenCalledWith('dark');
  });

  test('still applies and reports when the write fails', () => {
    // The paint and the callback must not depend on storage succeeding —
    // otherwise private mode leaves the palette button inert.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const onChange = vi.fn();
    render(<PaletteSwitcher active="classic" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'modern' }));

    expect(document.documentElement.getAttribute('data-palette')).toBe(
      'modern',
    );
    expect(onChange).toHaveBeenCalledWith('modern');
  });

  test('re-selecting the active palette still reports it', () => {
    const onChange = vi.fn();
    render(<PaletteSwitcher active="classic" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'classic' }));

    expect(onChange).toHaveBeenCalledWith('classic');
  });
});
