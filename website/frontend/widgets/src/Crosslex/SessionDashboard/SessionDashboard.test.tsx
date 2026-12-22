import {
  CrosslexStorageProvider,
  createMemoryAdapter,
  type MemoryStorageAdapter,
} from '@whitelotus/front-features';
import { B1Words } from '@whitelotus/mock-test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { SessionDashboard } from './SessionDashboard';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as BadgesDrawer.test.tsx.
afterEach(cleanup);

// useCoachMark persists dismissal straight to localStorage (crosslex:coach_marks)
// rather than through the storage adapter, so the memory adapter does not
// isolate it. Without this, any earlier test that clicks Start dismisses the
// dashboard tip for every test that follows.
beforeEach(() => localStorage.clear());

/** Three seen words is the threshold that unlocks the review-only rates. */
const threeSeen = {
  [B1Words[0]]: { count: 2, accuracy: 1, lastSeen: 0 },
  [B1Words[1]]: { count: 2, accuracy: 1, lastSeen: 0 },
  [B1Words[2]]: { count: 2, accuracy: 1, lastSeen: 0 },
};

type Options = {
  wordsSeen?: Record<
    string,
    { count: number; accuracy: number; lastSeen: number }
  >;
  learningRate?: 'review' | 'easy' | 'balanced' | 'intensive';
  sessionFilter?: string | null;
  onStart?: (duration: number, filter: unknown) => void;
  coachMarksEnabled?: boolean;
};

function renderDashboard(options: Options = {}) {
  const adapter: MemoryStorageAdapter = createMemoryAdapter({
    wordsSeen: options.wordsSeen ?? {},
    learningRate: options.learningRate ?? 'balanced',
    sessionFilter: (options.sessionFilter ?? null) as never,
  });
  const onStart = options.onStart ?? vi.fn();

  const wrap = (ui: ReactNode) =>
    render(
      <CrosslexStorageProvider adapter={adapter}>{ui}</CrosslexStorageProvider>,
    );

  const result = wrap(
    <SessionDashboard
      onStart={onStart}
      coachMarksEnabled={options.coachMarksEnabled ?? false}
    />,
  );

  return { ...result, adapter, onStart };
}

const durationInput = () =>
  screen.getByLabelText('Duration (minutes)') as HTMLInputElement;
const filterSelect = () => screen.getByLabelText('Filter') as HTMLSelectElement;
const startButton = () => screen.getByText('Start →');

describe('duration', () => {
  it('starts at five minutes', () => {
    renderDashboard();

    expect(durationInput().value).toBe('5');
  });

  it('clamps above the 120-minute maximum', () => {
    // The input also carries max={120}, but a typed value bypasses that, so
    // the handler has to clamp as well.
    renderDashboard();

    fireEvent.change(durationInput(), { target: { value: '500' } });

    expect(durationInput().value).toBe('120');
  });

  it('floors a zero or negative duration at one minute', () => {
    renderDashboard();

    fireEvent.change(durationInput(), { target: { value: '0' } });
    expect(durationInput().value).toBe('1');

    fireEvent.change(durationInput(), { target: { value: '-20' } });
    expect(durationInput().value).toBe('1');
  });

  it('falls back to one minute when the field is cleared', () => {
    // parseInt('') is NaN; without the isNaN branch the input would go blank
    // and onStart would fire with NaN.
    renderDashboard();

    fireEvent.change(durationInput(), { target: { value: '' } });

    expect(durationInput().value).toBe('1');
  });

  it('passes the chosen duration to onStart', () => {
    const onStart = vi.fn();
    renderDashboard({ onStart });

    fireEvent.change(durationInput(), { target: { value: '15' } });
    fireEvent.click(startButton());

    expect(onStart).toHaveBeenCalledWith(15, null);
  });
});

describe('learning rate availability', () => {
  it('hides review-only rates until three words have been seen', () => {
    // Review and Easy introduce no (or almost no) new words, so offering them
    // to someone with nothing to review would produce an empty session.
    renderDashboard({ wordsSeen: {} });

    expect(screen.queryByText(/^Review$/)).toBeNull();
    expect(screen.queryByText(/^Easy$/)).toBeNull();
    expect(screen.getAllByText(/^Balanced$/).length).toBeGreaterThan(0);
  });

  it('offers them once three words have been seen', () => {
    renderDashboard({ wordsSeen: threeSeen });

    expect(screen.getAllByText(/^Review$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Easy$/).length).toBeGreaterThan(0);
  });

  it('downgrades a saved review rate that is no longer selectable', () => {
    // Someone who used Review, then cleared their progress, would otherwise
    // land on a rate that is not in the list.
    const { container } = renderDashboard({
      wordsSeen: {},
      learningRate: 'review',
    });

    const inline = container.querySelector(
      '#session-rate-inline',
    ) as HTMLSelectElement;
    expect(inline.value).toBe('balanced');
  });

  it('keeps a saved review rate when it is still selectable', () => {
    const { container } = renderDashboard({
      wordsSeen: threeSeen,
      learningRate: 'review',
    });

    const inline = container.querySelector(
      '#session-rate-inline',
    ) as HTMLSelectElement;
    expect(inline.value).toBe('review');
  });

  it('persists a rate change', () => {
    const { container, adapter } = renderDashboard({ wordsSeen: threeSeen });

    const inline = container.querySelector(
      '#session-rate-inline',
    ) as HTMLSelectElement;
    fireEvent.change(inline, { target: { value: 'intensive' } });

    expect(adapter.read().learningRate).toBe('intensive');
  });
});

describe('filter', () => {
  it('defaults to all words', () => {
    renderDashboard();

    expect(filterSelect().value).toBe('');
  });

  it('offers a part-of-speech group for a pool containing verbs', () => {
    renderDashboard();

    expect(screen.getByText('Verbs only')).toBeTruthy();
  });

  it('persists a filter change and passes it to onStart', () => {
    const onStart = vi.fn();
    const { adapter } = renderDashboard({ onStart });

    fireEvent.change(filterSelect(), { target: { value: 'verbs_only' } });
    fireEvent.click(startButton());

    expect(adapter.read().sessionFilter).toBe('verbs_only');
    expect(onStart).toHaveBeenCalledWith(5, 'verbs_only');
  });

  it('turns the empty option back into null rather than an empty string', () => {
    // SessionFilter is `WordTheme | PartOfSpeechFilter | null`; an empty
    // string would not match any pool filter and would narrow the session to
    // nothing.
    const onStart = vi.fn();
    const { adapter } = renderDashboard({
      sessionFilter: 'verbs_only',
      onStart,
    });

    fireEvent.change(filterSelect(), { target: { value: '' } });

    expect(adapter.read().sessionFilter).toBeNull();
  });
});

describe('all words seen', () => {
  const everyWordSeen = Object.fromEntries(
    B1Words.map(key => [key, { count: 1, accuracy: 1, lastSeen: 0 }]),
  );

  it('warns that no new words will appear, on a new-word rate', () => {
    renderDashboard({ wordsSeen: everyWordSeen, learningRate: 'balanced' });

    expect(
      screen.getByText(new RegExp(`seen all ${B1Words.length} words`)),
    ).toBeTruthy();
  });

  it('stays quiet on a review rate, where no new words is the point', () => {
    renderDashboard({ wordsSeen: everyWordSeen, learningRate: 'review' });

    expect(screen.queryByText(/seen all/)).toBeNull();
  });

  it('stays quiet while words remain unseen', () => {
    renderDashboard({ wordsSeen: threeSeen, learningRate: 'balanced' });

    expect(screen.queryByText(/seen all/)).toBeNull();
  });
});

describe('coach mark', () => {
  const tipText = /Read a word card, then answer questions/;

  it('is shown when coach marks are enabled and the tip is undismissed', () => {
    renderDashboard({ coachMarksEnabled: true });

    expect(screen.getByText(tipText)).toBeTruthy();
  });

  it('is suppressed when coach marks are disabled', () => {
    renderDashboard({ coachMarksEnabled: false });

    expect(screen.queryByText(tipText)).toBeNull();
  });

  it('is dismissed by starting a session', () => {
    // Starting is itself the lesson, so the tip should not be waiting on the
    // way back.
    renderDashboard({ coachMarksEnabled: true });
    expect(screen.getByText(tipText)).toBeTruthy();

    fireEvent.click(startButton());

    expect(screen.queryByText(tipText)).toBeNull();
  });
});

describe('word metrics panel', () => {
  it('is omitted entirely until a word has been introduced', () => {
    // WordMetricsPanel returns null with no intro events, so the dashboard
    // opens on the start form rather than an empty stats card.
    renderDashboard();

    expect(screen.queryByText('Seed planted')).toBeNull();
    expect(screen.getByText('Start a session')).toBeTruthy();
  });
});

describe('the learning rate at every breakpoint', () => {
  // The rate is offered three times over -- a select for tablet, another for
  // mobile, and SelectableCards for desktop -- each wired separately to
  // handleRateChange. CSS hides two of the three, but jsdom applies no CSS,
  // so all three are reachable here and each wiring can be checked.
  const rateSelects = () =>
    screen
      .getAllByRole('combobox')
      .filter(el =>
        Array.from(el.querySelectorAll('option')).some(o =>
          o.textContent?.startsWith('Balanced'),
        ),
      );

  it('offers it in two selects and one card group', () => {
    renderDashboard();

    // The selects label their options "Balanced — subtitle"; only the desktop
    // cards render the bare label.
    expect(rateSelects()).toHaveLength(2);
    expect(screen.getAllByText('Balanced')).toHaveLength(1);
  });

  it('persists a change made in either select', () => {
    const { adapter } = renderDashboard();

    rateSelects().forEach((select, i) => {
      const target = i === 0 ? 'intensive' : 'balanced';
      fireEvent.change(select, { target: { value: target } });
      expect(adapter.read().learningRate).toBe(target);
    });
  });

  it('persists a change made from the desktop cards', () => {
    // The cards call handleRateChange directly rather than through a change
    // event, so this is a separate path from both selects.
    const { adapter } = renderDashboard();

    const card = screen
      .getAllByText('Intensive')
      .map(el => el.closest('button, [role="button"]'))
      .find((el): el is HTMLElement => el !== null)!;
    fireEvent.click(card);

    expect(adapter.read().learningRate).toBe('intensive');
  });
});

describe('the adjective-grammar filter group', () => {
  // getThemesForPool only surfaces a theme once at least five words in the
  // level carry it. A1 has ten irregular-comparison words and A2 eight, but
  // B1 -- the default the rest of this suite runs at -- has two, so the
  // optgroup is absent there and present at A1. That threshold is the whole
  // behaviour: a filter leading to a three-word pool is worse than no filter.
  const renderAtLevel = (activeLevel: 'a1' | 'b1') => {
    const adapter: MemoryStorageAdapter = createMemoryAdapter({
      wordsSeen: {},
      learningRate: 'balanced',
      activeLevel,
    });
    render(
      <CrosslexStorageProvider adapter={adapter}>
        <SessionDashboard onStart={vi.fn()} coachMarksEnabled={false} />
      </CrosslexStorageProvider>,
    );
  };

  it('appears at a level with enough irregular-comparison words', () => {
    renderAtLevel('a1');

    expect(screen.getByText('Irregular comparison')).toBeTruthy();
  });

  it('is absent at a level that has too few', () => {
    renderAtLevel('b1');

    expect(screen.queryByText('Irregular comparison')).toBeNull();
  });
});
