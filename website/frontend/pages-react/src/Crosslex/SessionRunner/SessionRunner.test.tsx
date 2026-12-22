import {
  CrosslexStorageProvider,
  createMemoryAdapter,
  type MemoryStorageAdapter,
} from '@whitelotus/front-features';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SessionRunner } from './SessionRunner';

// The front-widgets barrel exports StreakMoment alongside WordDetail, so
// importing it pulls in lottie-react, whose lottie-web dependency reaches for
// a 2D canvas context at load time and throws under jsdom. Nothing here
// renders an animation.
vi.mock('lottie-react', () => ({ default: () => null }));

afterEach(cleanup);

// useCoachMark writes straight to localStorage rather than through the
// adapter, so the memory adapter does not isolate it — without this, the
// first test to dismiss a tip hides it from every test that follows.
beforeEach(() => localStorage.clear());

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

type Options = {
  durationMinutes?: number;
  sessionTimeout?: number;
  knownWordConfirmed?: boolean;
  autoAdvanceCorrectSeconds?: number;
  autoAdvanceWrongSeconds?: number;
};

const renderRunner = (options: Options = {}) => {
  const onComplete = vi.fn();
  const adapter: MemoryStorageAdapter = createMemoryAdapter({
    sessionTimeout: options.sessionTimeout ?? 5,
    knownWordConfirmed: options.knownWordConfirmed ?? false,
    autoAdvanceCorrectSeconds: options.autoAdvanceCorrectSeconds ?? 0,
    autoAdvanceWrongSeconds: options.autoAdvanceWrongSeconds ?? 0,
  });

  const view = render(
    <CrosslexStorageProvider adapter={adapter}>
      <SessionRunner
        sessionId={1}
        durationMinutes={options.durationMinutes ?? 30}
        onComplete={onComplete}
      />
    </CrosslexStorageProvider>,
  );

  return { ...view, onComplete, adapter };
};

const gotIt = () => screen.getByRole('button', { name: 'Got it →' });

describe('what a session opens with', () => {
  it('shows a progress bar, a word and the footer', () => {
    // A cold start can only introduce, so the first card is a word intro.
    renderRunner();

    expect(screen.getByRole('button', { name: 'Got it →' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'End session' })).toBeDefined();
    expect(
      screen.getByRole('button', { name: 'Already know it' }),
    ).toBeDefined();
  });

  it('advances to an exercise when the word is read', () => {
    // Rule 2 of the scheduler: the word just introduced is quizzed next.
    renderRunner();

    fireEvent.click(gotIt());

    expect(
      screen.queryByRole('button', { name: 'Already know it' }),
    ).toBeNull();
  });
});

describe('ending the session by hand', () => {
  it('reports the tallies so far', () => {
    const { onComplete } = renderRunner();

    fireEvent.click(screen.getByRole('button', { name: 'End session' }));

    expect(onComplete).toHaveBeenCalledWith({
      wordsNew: 1,
      wordsReviewed: 0,
      cardsDone: 0,
      correctCount: 0,
    });
  });

  it('counts the cards already answered', () => {
    const { onComplete } = renderRunner();
    fireEvent.click(gotIt());

    fireEvent.click(screen.getByRole('button', { name: 'End session' }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ wordsNew: 1, wordsReviewed: 1 }),
    );
  });
});

describe('inactivity', () => {
  it('ends the session after the configured timeout', () => {
    // The timeout is read once into a ref at mount, in minutes.
    vi.useFakeTimers();
    const { onComplete } = renderRunner({ sessionTimeout: 2 });

    act(() => void vi.advanceTimersByTime(2 * 60 * 1000));

    expect(onComplete).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('does not end it early', () => {
    vi.useFakeTimers();
    const { onComplete } = renderRunner({ sessionTimeout: 2 });

    act(() => void vi.advanceTimersByTime(2 * 60 * 1000 - 1));

    expect(onComplete).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('is reset by answering, so an active learner is never cut off', () => {
    // Every advance resets the timer; this is why a long session with steady
    // activity never times out.
    vi.useFakeTimers();
    const { onComplete } = renderRunner({ sessionTimeout: 2 });

    act(() => void vi.advanceTimersByTime(90_000));
    act(() => void fireEvent.click(gotIt()));
    act(() => void vi.advanceTimersByTime(90_000));

    expect(onComplete).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('reports the latest tallies, not the ones from mount', () => {
    // The runner state is held in a ref precisely so the timeout callback —
    // registered once — reports where the session actually got to.
    vi.useFakeTimers();
    const { onComplete } = renderRunner({ sessionTimeout: 2 });

    act(() => void fireEvent.click(gotIt()));
    act(() => void vi.advanceTimersByTime(2 * 60 * 1000));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ wordsReviewed: 1 }),
    );
    vi.useRealTimers();
  });
});

describe('marking a word as already known', () => {
  const alreadyKnow = () =>
    screen.getByRole('button', { name: 'Already know it' });
  // The dialog's confirm button is "Already know it →" — the arrow is what
  // distinguishes it from the footer button that opened the dialog.
  const confirm = () =>
    screen.getByRole('button', { name: 'Already know it →' });
  const dialogHeading = () => screen.queryByText('Mark as known?');

  it('asks for confirmation the first time', () => {
    renderRunner({ knownWordConfirmed: false });

    fireEvent.click(alreadyKnow());

    expect(dialogHeading()).not.toBeNull();
    expect(screen.getByText(/removed from your future sessions/)).toBeDefined();
  });

  it('adds the word and moves on once confirmed', () => {
    const { adapter } = renderRunner({ knownWordConfirmed: false });
    fireEvent.click(alreadyKnow());

    fireEvent.click(confirm());

    expect(adapter.read().knownWords).toHaveLength(1);
    expect(dialogHeading()).toBeNull();
  });

  it('skips the prompt entirely once the learner has opted out of it', () => {
    // knownWordConfirmed is the "don't ask again" flag.
    const { adapter } = renderRunner({ knownWordConfirmed: true });

    fireEvent.click(alreadyKnow());

    expect(dialogHeading()).toBeNull();
    expect(adapter.read().knownWords).toHaveLength(1);
  });

  it('remembers "don\'t show this again" for future words', () => {
    // Ticking the box is what sets the flag the branch above reads.
    const { adapter } = renderRunner({ knownWordConfirmed: false });
    fireEvent.click(alreadyKnow());

    fireEvent.click(screen.getByLabelText("Don't show this again"));
    fireEvent.click(confirm());

    expect(adapter.read().knownWordConfirmed).toBe(true);
  });

  it('leaves the flag alone when the box is not ticked', () => {
    const { adapter } = renderRunner({ knownWordConfirmed: false });
    fireEvent.click(alreadyKnow());

    fireEvent.click(confirm());

    expect(adapter.read().knownWordConfirmed).toBe(false);
  });

  it('changes nothing when the prompt is cancelled', () => {
    const { adapter } = renderRunner({ knownWordConfirmed: false });
    fireEvent.click(alreadyKnow());

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(adapter.read().knownWords).toHaveLength(0);
    expect(dialogHeading()).toBeNull();
  });
});

describe('advancing while a flip card is open', () => {
  // The word-intro card shows a grid of flip cards. If the learner advances
  // with one expanded, advancing immediately would yank the panel away
  // mid-read, so the runner defers it: it signals the card to close, and the
  // advance fires once the card reports it has closed.
  const openFlipCard = () => {
    // The flip cards are divs with onClick rather than buttons, and their
    // titles come from whichever word the scheduler drew — so they are
    // reached structurally. The expanded panel carries a Close button, which
    // is the proof that one actually opened.
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();

    const cards = document.querySelectorAll('[class*="cursor-pointer"]');
    expect(cards.length).toBeGreaterThan(0);
    fireEvent.click(cards[0]);

    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeNull();
  };

  it('does not advance straight away', () => {
    vi.useFakeTimers();
    renderRunner();
    openFlipCard();

    fireEvent.click(gotIt());

    // Still on the word intro: "Already know it" only shows there.
    expect(
      screen.queryByRole('button', { name: 'Already know it' }),
    ).not.toBeNull();
    vi.useRealTimers();
  });

  it('advances once the card reports itself closed', () => {
    // ExpandableSectionCard waits 50ms after the close signal before calling
    // back, which is the delay being waited out here.
    vi.useFakeTimers();
    renderRunner();
    openFlipCard();
    fireEvent.click(gotIt());

    act(() => void vi.advanceTimersByTime(50));

    expect(
      screen.queryByRole('button', { name: 'Already know it' }),
    ).toBeNull();
    vi.useRealTimers();
  });

  it('advances immediately when no card is open', () => {
    // The deferral must not apply to the ordinary case.
    renderRunner();

    fireEvent.click(gotIt());

    expect(
      screen.queryByRole('button', { name: 'Already know it' }),
    ).toBeNull();
  });
});

describe('answering an exercise', () => {
  it('locks in the answer and resets the inactivity timer', () => {
    // Which exercise type the scheduler draws is random, so the answer is
    // given by clicking whichever option is offered — right or wrong does not
    // matter here. The options are clickable divs rather than buttons, like
    // the flip cards.
    //
    // The footer's primary button is always in the DOM and merely hidden
    // until there is an action, so "did the answer register?" is asked of its
    // visibility, not its presence — querying for the button alone passes
    // either way.
    vi.useFakeTimers();
    const { onComplete } = renderRunner({ sessionTimeout: 2 });
    act(() => void fireEvent.click(gotIt()));

    const primary = () =>
      screen.getByRole('button', { name: /Next →|Review word →/ });
    expect(primary().className).toContain('invisible');

    const options = document.querySelectorAll('[class*="cursor-pointer"]');
    expect(options.length).toBeGreaterThan(0);

    act(() => void vi.advanceTimersByTime(90_000));
    act(() => void fireEvent.click(options[0]));

    expect(primary().className).not.toContain('invisible');

    // And the timer restarted: 90s before the answer plus 90s after exceeds
    // the two-minute timeout, but neither stretch alone does.
    act(() => void vi.advanceTimersByTime(90_000));
    expect(onComplete).not.toHaveBeenCalled();

    vi.useRealTimers();
  });
});
