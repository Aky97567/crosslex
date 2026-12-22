import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { StorageSection } from './StorageSection';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as BadgesDrawer.test.tsx.
afterEach(cleanup);

// readStorageUsage reads localStorage directly rather than through the
// adapter, so the real store is what has to be seeded.
beforeEach(() => localStorage.clear());

const rowFor = (label: string) =>
  screen.getByText(label).parentElement as HTMLElement;

describe('the key labels', () => {
  it('names the leveled keys rather than showing their storage key', () => {
    // readStorageUsage reports these with a ':{level}' suffix, so a direct
    // map lookup misses them. Before this was fixed the panel showed
    // "crosslex:words_seen:b1" to the user.
    render(<StorageSection />);

    expect(screen.getByText('Words seen')).toBeDefined();
    expect(screen.getByText('Exercise log')).toBeDefined();
    expect(screen.getByText('Known words')).toBeDefined();
    expect(screen.queryByText(/^crosslex:/)).toBeNull();
  });

  it('names the global keys too', () => {
    render(<StorageSection />);

    expect(screen.getByText('Learning rate')).toBeDefined();
    expect(screen.getByText('Session timeout')).toBeDefined();
    expect(screen.getByText('Known-word prompt')).toBeDefined();
    expect(screen.getByText('Seen build')).toBeDefined();
    expect(screen.getByText('Active level')).toBeDefined();
  });

  it('labels every row it renders', () => {
    // The guard against a new key being added to readStorageUsage without a
    // label: any unmapped key falls through as a raw "crosslex:" string.
    render(<StorageSection />);

    expect(screen.queryByText(/crosslex:/)).toBeNull();
  });
});

describe('the sizes', () => {
  it('reports zero bytes for a key that holds nothing', () => {
    render(<StorageSection />);

    expect(rowFor('Learning rate').textContent).toContain('0 B');
  });

  it('reports plain bytes below a kilobyte', () => {
    localStorage.setItem('crosslex:learning_rate', 'intensive');

    render(<StorageSection />);

    expect(rowFor('Learning rate').textContent).toContain('9 B');
  });

  it('switches to kilobytes with one decimal past 1024 bytes', () => {
    localStorage.setItem('crosslex:exercise_log:b1', 'x'.repeat(2048));

    render(<StorageSection />);

    expect(rowFor('Exercise log').textContent).toContain('2.0 KB');
  });

  it('rounds kilobytes rather than truncating', () => {
    localStorage.setItem('crosslex:exercise_log:b1', 'x'.repeat(1536));

    render(<StorageSection />);

    expect(rowFor('Exercise log').textContent).toContain('1.5 KB');
  });
});

describe('the total', () => {
  it('is zero when nothing is stored', () => {
    render(<StorageSection />);

    expect(rowFor('Total').textContent).toContain('0 B');
  });

  it('adds up every row', () => {
    localStorage.setItem('crosslex:learning_rate', 'abcde'); // 5 B
    localStorage.setItem('crosslex:session_timeout', '12'); // 2 B

    render(<StorageSection />);

    expect(rowFor('Total').textContent).toContain('7 B');
  });

  it('is formatted on the same scale as the rows', () => {
    localStorage.setItem('crosslex:exercise_log:b1', 'x'.repeat(1024));

    render(<StorageSection />);

    expect(rowFor('Total').textContent).toContain('1.0 KB');
  });
});

describe('the disclosure', () => {
  it('states that nothing leaves the browser', () => {
    // This is the claim the privacy notice makes, so it is worth pinning that
    // the panel actually says it.
    render(<StorageSection />);

    expect(
      screen.getByText(/stored locally in your browser and never sent/),
    ).toBeDefined();
  });
});
