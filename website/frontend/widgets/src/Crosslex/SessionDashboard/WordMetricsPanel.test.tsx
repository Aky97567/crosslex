import {
  CrosslexStorageProvider,
  createMemoryAdapter,
} from '@whitelotus/front-features';
import type { ExerciseEvent } from '@whitelotus/front-features';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { WordMetricsPanel } from './WordMetricsPanel';

afterEach(cleanup);

const intro = (wordKey: string): ExerciseEvent => ({
  ts: 1,
  sessionId: 1,
  wordKey,
  type: 'intro',
});

const answer = (wordKey: string, correct: boolean): ExerciseEvent => ({
  ts: 2,
  sessionId: 1,
  wordKey,
  type: 'exercise',
  exerciseType: 'meaningGuess',
  correct,
});

/** A word at each readiness level, per computeWordMetrics. */
const seeded = [intro('wohnung')];
const familiar = [intro('zug'), answer('zug', true), answer('zug', true)];
const wired = [
  intro('haus'),
  answer('haus', true),
  answer('haus', true),
  answer('haus', true),
  answer('haus', true),
];

const renderPanel = (
  options: {
    exerciseLog?: ExerciseEvent[];
    streak?: { count: number; bestCount: number; lastSessionDate: string };
    onWordClick?: (wordKey: string) => void;
  } = {},
) => {
  const adapter = createMemoryAdapter({
    exerciseLog: options.exerciseLog ?? [...seeded, ...familiar, ...wired],
    streak: options.streak ?? null,
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );

  return render(<WordMetricsPanel onWordClick={options.onWordClick} />, {
    wrapper,
  });
};

describe('before any words are introduced', () => {
  it('renders nothing rather than an empty progress card', () => {
    // A card reading "0 words introduced" on a first visit is noise, so the
    // panel removes itself entirely.
    const { container } = renderPanel({ exerciseLog: [] });

    expect(container.firstChild).toBeNull();
  });

  it('counts distinct introduced words, not log entries', () => {
    // The log holds one intro plus several exercises for the same word; the
    // total must not multiply.
    renderPanel({ exerciseLog: wired });

    expect(screen.getByText(/^1 word introduced/)).toBeDefined();
  });

  it('pluralises the total', () => {
    renderPanel();

    expect(screen.getByText(/^3 words introduced/)).toBeDefined();
  });
});

describe('the three readiness buckets', () => {
  it('shows a count for each level', () => {
    renderPanel();

    expect(screen.getByText('Seed planted')).toBeDefined();
    expect(screen.getByText('Familiar')).toBeDefined();
    expect(screen.getByText('Wired')).toBeDefined();
  });

  it('describes the threshold each bucket represents', () => {
    renderPanel();

    expect(screen.getByText('≥2 correct')).toBeDefined();
    expect(screen.getByText('≥4 correct')).toBeDefined();
  });
});

describe('expanding a bucket', () => {
  it('lists the words at that level', () => {
    renderPanel();

    fireEvent.click(screen.getByText('Wired'));

    expect(screen.getByText(/^Wired \(1\)$/)).toBeDefined();
    expect(screen.getByText('Haus')).toBeDefined();
  });

  it("shows only that level's words", () => {
    renderPanel();

    fireEvent.click(screen.getByText('Wired'));

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('collapses again when the same bucket is clicked', () => {
    // It is a toggle, so the second tap is how a user closes the list.
    renderPanel();
    fireEvent.click(screen.getByText('Wired'));

    fireEvent.click(screen.getByText('Wired'));

    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('switches buckets rather than opening both', () => {
    renderPanel();
    fireEvent.click(screen.getByText('Wired'));

    fireEvent.click(screen.getByText('Familiar'));

    expect(screen.getByText(/^Familiar \(1\)$/)).toBeDefined();
    expect(screen.queryByText(/^Wired \(1\)$/)).toBeNull();
  });

  it('labels a word with its display name, not its storage key', () => {
    renderPanel();

    fireEvent.click(screen.getByText('Seed planted'));

    expect(screen.getByText('Wohnung')).toBeDefined();
    expect(screen.queryByText('wohnung')).toBeNull();
  });

  it('falls back to the key for a word no longer in the data', () => {
    renderPanel({ exerciseLog: [intro('a-deleted-word')] });

    fireEvent.click(screen.getByText('Seed planted'));

    expect(screen.getByText('a-deleted-word')).toBeDefined();
  });
});

describe('word links', () => {
  it('makes each word clickable when the parent wants them to be', () => {
    const onWordClick = vi.fn();
    renderPanel({ onWordClick });
    fireEvent.click(screen.getByText('Wired'));

    fireEvent.click(screen.getByText('Haus'));

    expect(onWordClick).toHaveBeenCalledWith('haus');
  });

  it('renders plain badges when there is no handler', () => {
    // Otherwise the words would look tappable and do nothing.
    renderPanel({ onWordClick: undefined });

    fireEvent.click(screen.getByText('Wired'));

    expect(screen.queryByRole('button', { name: 'Haus' })).toBeNull();
  });
});

describe('the streak note', () => {
  it('is absent without a streak', () => {
    renderPanel({ streak: undefined });

    expect(screen.queryByText(/day streak/)).toBeNull();
  });

  it('reports the current streak', () => {
    renderPanel({
      streak: { count: 4, bestCount: 4, lastSessionDate: '2020-01-01' },
    });

    expect(screen.getByText(/4-day streak/)).toBeDefined();
  });

  it('ticks the streak once today has been practised', () => {
    const today = new Date().toLocaleDateString('sv');

    renderPanel({
      streak: { count: 4, bestCount: 4, lastSessionDate: today },
    });

    expect(screen.getByText(/4-day streak ✓/)).toBeDefined();
  });

  it('omits the tick when today is still outstanding', () => {
    renderPanel({
      streak: { count: 4, bestCount: 4, lastSessionDate: '2020-01-01' },
    });

    expect(screen.queryByText(/✓/)).toBeNull();
  });
});
