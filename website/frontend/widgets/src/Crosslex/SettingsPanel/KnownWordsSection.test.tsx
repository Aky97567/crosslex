import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addKnownWord, readKnownWords } from '@whitelotus/front-features';

import { KnownWordsSection } from './KnownWordsSection';

afterEach(cleanup);

// Known words are read straight from sessionStorage, and the key is scoped to
// the active level, so seeding goes through the real helper.
beforeEach(() => localStorage.clear());

describe('with nothing marked known', () => {
  it('explains what the list is for instead of showing an empty box', () => {
    render(<KnownWordsSection />);

    expect(screen.getByText(/No known words yet/)).toBeDefined();
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});

describe('listing known words', () => {
  it('shows one row per word', () => {
    addKnownWord('wohnung');
    addKnownWord('zug');

    render(<KnownWordsSection />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('labels a word with its article, the way the learner saw it', () => {
    // The raw key is lowercase and articleless; showing "die Wohnung" is what
    // makes the row recognisable.
    addKnownWord('wohnung');

    render(<KnownWordsSection />);

    expect(screen.getByText('die Wohnung')).toBeDefined();
  });

  it('falls back to the raw key for a word no longer in the data', () => {
    // Word files get renamed and removed; a stale entry must still be
    // listed so it can be removed, rather than vanishing or crashing.
    addKnownWord('a-word-that-was-deleted');

    render(<KnownWordsSection />);

    expect(screen.getByText('a-word-that-was-deleted')).toBeDefined();
  });
});

describe('removing a word', () => {
  it('drops it from the list and from storage', () => {
    addKnownWord('wohnung');
    addKnownWord('zug');
    render(<KnownWordsSection />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove die Wohnung' }));

    expect(screen.queryByText('die Wohnung')).toBeNull();
    expect(readKnownWords()).not.toContain('wohnung');
  });

  it('leaves the other words alone', () => {
    addKnownWord('wohnung');
    addKnownWord('zug');
    render(<KnownWordsSection />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove die Wohnung' }));

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(readKnownWords()).toContain('zug');
  });

  it('shows the empty-state copy once the last word goes', () => {
    addKnownWord('wohnung');
    render(<KnownWordsSection />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove die Wohnung' }));

    expect(screen.getByText(/No known words yet/)).toBeDefined();
  });

  it('names the word in the button, not just "Remove"', () => {
    // Several identical "Remove" buttons would be unusable with a screen
    // reader, hence the per-word aria-label.
    addKnownWord('wohnung');
    addKnownWord('zug');

    render(<KnownWordsSection />);

    expect(
      screen.getByRole('button', { name: 'Remove die Wohnung' }),
    ).toBeDefined();
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(2);
  });
});
