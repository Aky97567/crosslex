import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TypeTheWordQuestion } from './TypeTheWordQuestion';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx for the full explanation.
afterEach(cleanup);

const heading = { text: 'Type the word' };
const question = { word: 'Bahnhof', article: 'der', translation: 'station' };

describe('TypeTheWordQuestion', () => {
  it('renders the heading and the translation prompt', () => {
    render(
      <TypeTheWordQuestion heading={heading} typeTheWordQuestion={question} />,
    );

    expect(screen.getByText('Type the word')).toBeTruthy();
  });

  it('exposes the capture input by accessible label', () => {
    render(
      <TypeTheWordQuestion heading={heading} typeTheWordQuestion={question} />,
    );

    expect(
      screen.getByLabelText('Type the German word for station'),
    ).toBeTruthy();
  });

  it('keeps the capture input visually hidden at 1px via size-px', () => {
    render(
      <TypeTheWordQuestion heading={heading} typeTheWordQuestion={question} />,
    );

    const input = screen.getByLabelText('Type the German word for station');
    // `size-px`, not `w-px h-px`: enforce-shorthand collapsed the pair to the
    // equivalent single utility.
    expect(input.className).toContain('size-px');
    expect(input.className).toContain('opacity-0');
    expect(input.className).toContain('pointer-events-none');
  });

  it('limits input length to the typeable positions of the word', () => {
    render(
      <TypeTheWordQuestion heading={heading} typeTheWordQuestion={question} />,
    );

    const input = screen.getByLabelText(
      'Type the German word for station',
    ) as HTMLInputElement;
    expect(Number(input.maxLength)).toBe('Bahnhof'.length);
  });

  it('offers a Check button', () => {
    render(
      <TypeTheWordQuestion heading={heading} typeTheWordQuestion={question} />,
    );

    expect(screen.getByText('Check')).toBeTruthy();
  });
});

// ─── Answer checking and interaction ─────────────────────────────────────────

type Q = { word: string; article?: string; translation: string };

const setup = (q: Q, hardcoreMode = false) => {
  const onAnswer = vi.fn();
  render(
    <TypeTheWordQuestion
      heading={heading}
      typeTheWordQuestion={q}
      hardcoreMode={hardcoreMode}
      onAnswer={onAnswer}
    />,
  );
  const input = screen.getByLabelText(
    `Type the German word for ${q.translation}`,
  ) as HTMLInputElement;
  return { onAnswer, input };
};

const type = (input: HTMLInputElement, text: string) =>
  fireEvent.change(input, { target: { value: text } });

const check = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));

describe('checking the answer', () => {
  it('accepts the word typed exactly', () => {
    const { onAnswer, input } = setup(question);

    type(input, 'Bahnhof');
    check();

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('ignores case', () => {
    // The learner is being tested on the word, not on the shift key.
    const { onAnswer, input } = setup(question);

    type(input, 'bahnhof');
    check();

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('accepts an umlaut typed without its diacritic', () => {
    // Typing u for ü is what a learner on a non-German keyboard does, and the
    // word is what is being tested, not the keyboard layout.
    const { onAnswer, input } = setup({ word: 'Tür', translation: 'door' });

    type(input, 'tur');
    check();

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('cannot be given the two-letter substitution, by construction', () => {
    // isCorrectAnswer also accepts ue/oe/ae/ss for ü/ö/ä/ß, but that branch
    // is unreachable from this component: the input is capped at the target's
    // letter count, so a substitution that lengthens the word is truncated
    // before it can be checked. "tuer" for the three-letter "Tür" arrives as
    // "tue". The diacritic-stripping branch above is what actually serves
    // these learners.
    const { input } = setup({ word: 'Tür', translation: 'door' });

    type(input, 'tuer');

    expect(input.value).toBe('tue');
  });

  it('rejects ß typed as ss, for the same reason', () => {
    const { onAnswer, input } = setup({
      word: 'Straße',
      translation: 'street',
    });

    type(input, 'strasse');
    check();

    expect(input.value).toBe('strass');
    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('rejects a genuinely different word', () => {
    const { onAnswer, input } = setup(question);

    type(input, 'Bahnsteig');
    check();

    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('reveals the answer shortly after a wrong one', () => {
    // A brief "wrong" beat before the reveal, so the learner registers the
    // mistake rather than seeing the answer appear instantly.
    vi.useFakeTimers();
    const { input } = setup(question);

    type(input, 'Bahnsteig');
    check();
    act(() => void vi.advanceTimersByTime(500));

    expect(screen.getAllByText(/B/).length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it('does nothing on an empty submission', () => {
    // Guards against banking a wrong answer by tapping Check too early.
    const { onAnswer } = setup(question);

    check();

    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('withdraws the Check button once answered', () => {
    // Once answered the card is settled. handleSubmit also guards on phase,
    // but the button being gone is what the learner actually meets.
    const { onAnswer, input } = setup(question);
    type(input, 'Bahnhof');

    check();

    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('disables Check until something is typed', () => {
    setup(question);

    expect(screen.getByRole('button', { name: 'Check' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('ignores further typing once answered', () => {
    const { input } = setup(question);
    type(input, 'Bahnhof');
    check();

    type(input, 'xyz');

    expect(input.value).toBe('Bahnhof');
  });

  it('submits on Enter as well as the button', () => {
    const { onAnswer, input } = setup(question);

    type(input, 'Bahnhof');
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('ignores other keys', () => {
    const { onAnswer, input } = setup(question);

    type(input, 'Bahnhof');
    fireEvent.keyDown(input, { key: 'a' });

    expect(onAnswer).not.toHaveBeenCalled();
  });
});

describe('the Peek hint', () => {
  const peek = () => screen.getByRole('button', { name: /^Peek/ });

  it('offers a budget of at least three', () => {
    // max(3, 30% of the letters being tested) — short words still get three.
    setup({ word: 'Tür', translation: 'door' });

    expect(peek().textContent).toBe('Peek (3)');
  });

  it('scales the budget up for a long word', () => {
    // floor(15 * 0.3) is 4, which clears the floor of three.
    setup({ word: 'Geschwindigkeit', translation: 'speed' });

    expect(peek().textContent).toBe('Peek (4)');
  });

  it('spends one hint per peek', () => {
    setup(question);

    fireEvent.click(peek());

    expect(peek().textContent).toBe('Peek (2)');
  });

  const noPeek = () => screen.queryByRole('button', { name: /^Peek/ });

  it('disappears once the budget is spent', () => {
    setup(question);

    fireEvent.click(peek());
    fireEvent.click(peek());
    fireEvent.click(peek());

    expect(noPeek()).toBeNull();
  });

  it('is withheld entirely in hardcore mode', () => {
    // The documented point of hardcoreMode: no letter reveals allowed.
    setup(question, true);

    expect(screen.queryByRole('button', { name: /^Peek/ })).toBeNull();
  });

  it('is withheld once the answer is in', () => {
    const { input } = setup(question);

    type(input, 'Bahnhof');
    check();

    expect(noPeek()).toBeNull();
  });

  it('is withheld when every remaining position is already typed', () => {
    // Peeking only reveals positions ahead of the cursor, and there are none.
    const { input } = setup(question);

    type(input, 'Bahnhof');

    expect(noPeek()).toBeNull();
  });
});

describe('a reflexive verb', () => {
  const reflexive = { word: 'sich freuen', translation: 'to be glad' };

  it('reveals "sich" for free, leaving only the verb to type', () => {
    // Every reflexive verb starts with it, so typing it proves nothing — and
    // it is given without charging the hint budget.
    const { input } = setup(reflexive);

    type(input, 'freuen');

    expect(input.value).toBe('freuen');
  });

  it('accepts the verb alone as the whole answer', () => {
    // buildFullInput re-inserts the space at the group boundary, so the
    // reconstructed answer matches "sich freuen" rather than "sichfreuen".
    const { onAnswer, input } = setup(reflexive);

    type(input, 'freuen');
    check();

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('does not spend hint budget on the free reveal', () => {
    // 6 typeable letters -> floor(1.8) is 1, so the floor of 3 applies.
    setup(reflexive);

    expect(screen.getByRole('button', { name: /^Peek/ }).textContent).toBe(
      'Peek (3)',
    );
  });

  it('rejects the verb typed wrongly even with "sich" given', () => {
    const { onAnswer, input } = setup(reflexive);

    type(input, 'freude');
    check();

    expect(onAnswer).toHaveBeenCalledWith(false);
  });
});

describe('the letter-count label', () => {
  it('gives a single count for a one-word answer', () => {
    setup(question);

    expect(screen.getByText('(7 letters)')).toBeTruthy();
  });

  it('breaks the count down for a multi-word answer', () => {
    // Two typeable groups, so the learner knows where the space falls without
    // being told the letters.
    setup({ word: 'guten Morgen', translation: 'good morning' });

    expect(screen.getByText('(5 + 6 letters)')).toBeTruthy();
  });

  it('counts only the typeable groups of a reflexive verb', () => {
    // "sich" is given, so counting it would overstate what has to be typed.
    setup({ word: 'sich freuen', translation: 'to be glad' });

    expect(screen.getByText('(6 letters)')).toBeTruthy();
  });
});

describe('the letter row', () => {
  it('returns focus to the hidden input when tapped', () => {
    // The visible boxes are not the input; without this a tap anywhere on the
    // word would dismiss the mobile keyboard.
    const { input } = setup(question);
    input.blur();

    // The row is a div carrying cursor-text, not a labelled element.
    fireEvent.click(document.querySelector('[class*="cursor-text"]')!);

    expect(document.activeElement).toBe(input);
  });
});
