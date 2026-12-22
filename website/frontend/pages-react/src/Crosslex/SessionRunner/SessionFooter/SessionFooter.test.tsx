import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { CardType } from '@whitelotus/front-features';

import { SessionFooter } from './SessionFooter';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers.
afterEach(cleanup);

// AutoAdvanceDialog measures itself with a ResizeObserver, which jsdom does
// not implement. Stubbed as in AutoAdvanceDialog.test.tsx.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

type Options = {
  cardType?: CardType;
  answered?: boolean | null;
  isReviewing?: boolean;
  isWordIntroCard?: boolean;
  isExerciseCard?: boolean;
  autoAdvanceCorrectSeconds?: number;
  autoAdvanceWrongSeconds?: number;
  dismissed?: Partial<{
    wordIntro: boolean;
    exercise: boolean;
    wrong: boolean;
  }>;
};

const renderFooter = (options: Options = {}) => {
  const handlers = {
    onAdvance: vi.fn(),
    onReviewWord: vi.fn(),
    onEndSession: vi.fn(),
    onAlreadyKnow: vi.fn(),
  };
  const marks = {
    wordIntroMark: {
      hasBeenDismissed: options.dismissed?.wordIntro ?? true,
      dismiss: vi.fn(),
    },
    exerciseMark: {
      hasBeenDismissed: options.dismissed?.exercise ?? true,
      dismiss: vi.fn(),
    },
    wrongMark: {
      hasBeenDismissed: options.dismissed?.wrong ?? true,
      dismiss: vi.fn(),
    },
  };

  render(
    <SessionFooter
      cardType={options.cardType ?? 'wordIntro'}
      wordKey="wohnung"
      answered={options.answered ?? null}
      isReviewing={options.isReviewing ?? false}
      isWordIntroCard={options.isWordIntroCard ?? false}
      isExerciseCard={options.isExerciseCard ?? false}
      autoAdvanceCorrectSeconds={options.autoAdvanceCorrectSeconds}
      autoAdvanceWrongSeconds={options.autoAdvanceWrongSeconds}
      {...handlers}
      {...marks}
    />,
  );

  return { ...handlers, ...marks };
};

/** The primary button is always rendered, sometimes only as a placeholder. */
const primary = () =>
  screen.getByRole('button', {
    name: /Got it →|Next →|Review word →/,
  });

describe('the primary action', () => {
  it('reads "Got it →" on a word introduction', () => {
    // Reading a word is not answering anything, so it advances with null.
    const { onAdvance } = renderFooter({ cardType: 'wordIntro' });

    fireEvent.click(primary());

    expect(primary().textContent).toBe('Got it →');
    expect(onAdvance).toHaveBeenCalledWith(null);
  });

  it('reads "Got it →" while reviewing, and records the answer as wrong', () => {
    // Review is reached only after a wrong answer, so leaving it books that
    // answer and queues the same card again.
    const { onAdvance } = renderFooter({
      cardType: 'meaningGuess',
      isReviewing: true,
      answered: false,
    });

    fireEvent.click(primary());

    expect(onAdvance).toHaveBeenCalledWith(false, {
      wordKey: 'wohnung',
      cardType: 'meaningGuess',
    });
  });

  it('reads "Next →" after a correct answer and advances with it', () => {
    const { onAdvance } = renderFooter({
      cardType: 'meaningGuess',
      answered: true,
      isExerciseCard: true,
    });

    fireEvent.click(primary());

    expect(primary().textContent).toBe('Next →');
    expect(onAdvance).toHaveBeenCalledWith(true);
  });

  it('reads "Review word →" after a wrong answer and opens the word', () => {
    // A wrong answer does not advance: the learner is sent back to the word
    // first, and the answer is recorded when they leave the review.
    const { onAdvance, onReviewWord } = renderFooter({
      cardType: 'meaningGuess',
      answered: false,
      isExerciseCard: true,
    });

    fireEvent.click(primary());

    expect(primary().textContent).toBe('Review word →');
    expect(onReviewWord).toHaveBeenCalledTimes(1);
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it('is present but inert on an unanswered exercise', () => {
    // Rendered invisible rather than removed, so the footer does not reflow
    // the moment an answer is given.
    const { onAdvance } = renderFooter({
      cardType: 'meaningGuess',
      answered: null,
      isExerciseCard: true,
    });

    const button = screen.getByRole('button', { name: 'Next →' });
    expect(button.className).toContain('invisible');

    fireEvent.click(button);
    expect(onAdvance).not.toHaveBeenCalled();
  });
});

describe('"Already know it"', () => {
  it('is offered on a word introduction', () => {
    const { onAlreadyKnow } = renderFooter({ cardType: 'wordIntro' });

    fireEvent.click(screen.getByRole('button', { name: 'Already know it' }));

    expect(onAlreadyKnow).toHaveBeenCalledTimes(1);
  });

  it('is withheld on an exercise', () => {
    // There is nothing to skip once the word is being quizzed.
    renderFooter({ cardType: 'meaningGuess', isExerciseCard: true });

    expect(
      screen.queryByRole('button', { name: 'Already know it' }),
    ).toBeNull();
  });

  it('is withheld while reviewing a word', () => {
    renderFooter({ cardType: 'wordIntro', isReviewing: true });

    expect(
      screen.queryByRole('button', { name: 'Already know it' }),
    ).toBeNull();
  });
});

describe('ending the session', () => {
  it('is always available', () => {
    const { onEndSession } = renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
    });

    fireEvent.click(screen.getByRole('button', { name: 'End session' }));

    expect(onEndSession).toHaveBeenCalledTimes(1);
  });
});

describe('coach marks', () => {
  it('shows the word-intro tip only on a word introduction', () => {
    renderFooter({
      cardType: 'wordIntro',
      isWordIntroCard: true,
      dismissed: { wordIntro: false },
    });

    expect(screen.getByText(/Take your time reading/)).toBeDefined();
  });

  it('shows the exercise tip only on an exercise', () => {
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      dismissed: { exercise: false },
    });

    expect(screen.getByText('Tap your answer to lock it in.')).toBeDefined();
  });

  it('shows the wrong-answer tip only after a wrong answer', () => {
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: false,
      dismissed: { wrong: false },
    });

    expect(screen.getByText(/Tap Review word →/)).toBeDefined();
  });

  it('withholds a tip whose card is not on screen', () => {
    // An undismissed mark that is irrelevant right now must stay hidden —
    // the wrong-answer tip before anything has been answered wrongly.
    renderFooter({
      cardType: 'wordIntro',
      isWordIntroCard: true,
      dismissed: { wordIntro: true, exercise: false, wrong: false },
    });

    expect(screen.queryByText('Tap your answer to lock it in.')).toBeNull();
    expect(screen.queryByText(/Tap Review word →/)).toBeNull();
  });

  it('dismisses through its own control, not the footer action', () => {
    const { wordIntroMark, onAdvance } = renderFooter({
      cardType: 'wordIntro',
      isWordIntroCard: true,
      dismissed: { wordIntro: false },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss tip' }));

    expect(wordIntroMark.dismiss).toHaveBeenCalledTimes(1);
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it('advances without dismissing, if the learner just presses on', () => {
    // The mark is advisory: pressing the primary action moves the session
    // along and leaves the tip to reappear on the next card of that kind.
    const { wordIntroMark, onAdvance } = renderFooter({
      cardType: 'wordIntro',
      isWordIntroCard: true,
      dismissed: { wordIntro: false },
    });

    fireEvent.click(primary());

    expect(onAdvance).toHaveBeenCalledWith(null);
    expect(wordIntroMark.dismiss).not.toHaveBeenCalled();
  });
});

describe('auto-advance', () => {
  it('counts down after an answered exercise', () => {
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: true,
      autoAdvanceCorrectSeconds: 4,
    });

    expect(screen.getByText(/Nice work/)).toBeDefined();
  });

  it('uses the wrong-answer message and delay after a wrong answer', () => {
    // Two separate settings, because a wrong answer needs longer to read.
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: false,
      autoAdvanceCorrectSeconds: 0,
      autoAdvanceWrongSeconds: 8,
    });

    expect(screen.getByText(/Let's review this word/)).toBeDefined();
  });

  it('is off when that outcome is set to zero seconds', () => {
    // Zero is the documented "off" value for each outcome independently.
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: true,
      autoAdvanceCorrectSeconds: 0,
    });

    expect(screen.queryByText(/Nice work/)).toBeNull();
  });

  it('never fires on a word introduction', () => {
    // "Got it →" is read-at-your-own-pace, not an answer.
    renderFooter({
      cardType: 'wordIntro',
      isWordIntroCard: true,
      autoAdvanceCorrectSeconds: 4,
    });

    expect(screen.queryByText(/Nice work/)).toBeNull();
  });

  it('never fires while reviewing', () => {
    renderFooter({
      cardType: 'meaningGuess',
      isReviewing: true,
      answered: false,
      autoAdvanceWrongSeconds: 8,
    });

    expect(screen.queryByText(/Let's review this word/)).toBeNull();
  });

  it('is suspended while a coach mark is showing', () => {
    // A coach mark exists to make the learner notice something; popping the
    // auto-advance dialog over it would defeat that. The countdown starts
    // fresh once the mark is dismissed.
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: false,
      autoAdvanceWrongSeconds: 8,
      dismissed: { wrong: false },
    });

    expect(screen.getByText(/Tap Review word →/)).toBeDefined();
    expect(screen.queryByText(/Let's review this word/)).toBeNull();
  });

  it('resumes once every relevant mark is dismissed', () => {
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: false,
      autoAdvanceWrongSeconds: 8,
      dismissed: { wrong: true },
    });

    expect(screen.getByText(/Let's review this word/)).toBeDefined();
  });

  it('is not blocked by an undismissed mark for another card type', () => {
    // The regression this guards: counting any undismissed mark, rather than
    // only the relevant one, silently disables auto-advance forever.
    renderFooter({
      cardType: 'meaningGuess',
      isExerciseCard: true,
      answered: true,
      autoAdvanceCorrectSeconds: 4,
      dismissed: { wordIntro: false, exercise: true, wrong: true },
    });

    expect(screen.getByText(/Nice work/)).toBeDefined();
  });
});
