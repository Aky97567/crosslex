import {
  CrosslexStorageProvider,
  createMemoryAdapter,
} from '@whitelotus/front-features';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { SessionComplete } from './SessionComplete';

afterEach(cleanup);

type Stats = {
  wordsNew?: number;
  wordsReviewed?: number;
  cardsDone?: number;
  correctCount?: number;
  streakCount?: number;
};

const renderComplete = (stats: Stats = {}) => {
  const onDone = vi.fn();
  const adapter = createMemoryAdapter();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );

  const view = render(
    <SessionComplete
      wordsNew={stats.wordsNew ?? 2}
      wordsReviewed={stats.wordsReviewed ?? 3}
      cardsDone={stats.cardsDone ?? 4}
      correctCount={stats.correctCount ?? 3}
      streakCount={stats.streakCount}
      onDone={onDone}
    />,
    { wrapper },
  );
  return { ...view, onDone, adapter };
};

const line = (label: RegExp) =>
  screen.getByText(label).parentElement?.textContent ?? '';

describe('the summary', () => {
  it('reports each tally from the session', () => {
    renderComplete({ wordsNew: 2, wordsReviewed: 5, cardsDone: 8 });

    expect(line(/New words introduced/)).toContain('2');
    expect(line(/Words reviewed/)).toContain('5');
    expect(line(/Cards completed/)).toContain('8');
  });

  it('computes accuracy as a whole percentage', () => {
    renderComplete({ cardsDone: 4, correctCount: 3 });

    expect(line(/Accuracy/)).toContain('75%');
  });

  it('rounds accuracy rather than printing a long decimal', () => {
    renderComplete({ cardsDone: 3, correctCount: 2 });

    expect(line(/Accuracy/)).toContain('67%');
  });

  it('reports zero accuracy rather than NaN for a session with no cards', () => {
    // An intro-only session divides by zero; NaN% would reach the screen.
    renderComplete({ cardsDone: 0, correctCount: 0 });

    expect(line(/Accuracy/)).toContain('0%');
  });
});

describe('the streak line', () => {
  it('is shown with the day count', () => {
    renderComplete({ streakCount: 5 });

    expect(line(/Streak/)).toContain('5 days');
  });

  it('says "day" for a streak of one', () => {
    renderComplete({ streakCount: 1 });

    expect(line(/Streak/)).toContain('1 day');
    expect(screen.queryByText(/1 days/)).toBeNull();
  });

  it('is omitted when there is no streak to report', () => {
    renderComplete({ streakCount: undefined });

    expect(screen.queryByText(/Streak/)).toBeNull();
  });

  it('is omitted for a streak of zero, without leaving a stray "0"', () => {
    // `streakCount && streakCount > 0 &&` evaluates to the *number* 0 when the
    // count is 0, and React renders a 0 as text — the summary ended
    // "Accuracy: 75%0". The guard compares explicitly so nothing renders.
    //
    // Asserted as a stray text node rather than by matching the text: the
    // rendered output was "75%0Done", where /\b0\b/ finds no boundary between
    // the 0 and the D, so a text match silently passes.
    renderComplete({ streakCount: 0 });

    expect(screen.queryByText(/Streak/)).toBeNull();

    const statsBlock = screen.getByText(/Accuracy/).parentElement!;
    const strayText = Array.from(statsBlock.childNodes).filter(
      node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    );
    expect(strayText).toHaveLength(0);
  });
});

describe('finishing', () => {
  it('hands control back to the app', () => {
    const { onDone } = renderComplete();

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('refreshes stored state on mount so the dashboard is current', () => {
    // The session wrote straight to localStorage through sessionStorage
    // helpers, so the provider's snapshot is stale until this runs.
    const adapter = createMemoryAdapter();
    const spy = vi.spyOn(adapter, 'read');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <CrosslexStorageProvider adapter={adapter}>
        {children}
      </CrosslexStorageProvider>
    );

    render(
      <SessionComplete
        wordsNew={1}
        wordsReviewed={1}
        cardsDone={1}
        correctCount={1}
        onDone={vi.fn()}
      />,
      { wrapper },
    );

    // Once for the provider's lazy initial state, once for the refresh.
    expect(spy.mock.calls.length).toBeGreaterThan(1);
  });
});
