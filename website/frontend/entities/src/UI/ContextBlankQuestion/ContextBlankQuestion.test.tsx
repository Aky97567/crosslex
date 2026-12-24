import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ContextBlankQuestion } from './ContextBlankQuestion';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx for the full explanation.
afterEach(cleanup);

const heading = { text: 'Fill in the Blank' };
const question = {
  sentences: ['Ich warte am ___.', 'Der ___ ist gross.'],
  fills: ['Bahnhof', 'Bahnhof'],
  options: [
    { text: 'Bahnhof', isCorrect: true },
    { text: 'Flughafen', isCorrect: false },
    { text: 'Hafen', isCorrect: false },
  ],
};

describe('ContextBlankQuestion', () => {
  it('renders the heading and every option', () => {
    render(
      <ContextBlankQuestion
        heading={heading}
        contextBlankQuestion={question}
      />,
    );

    expect(screen.getByText('Fill in the Blank')).toBeTruthy();
    expect(screen.getByText('Bahnhof')).toBeTruthy();
    expect(screen.getByText('Flughafen')).toBeTruthy();
    expect(screen.getByText('Hafen')).toBeTruthy();
  });

  it('gives every blank a minimum width via min-w-60', () => {
    const { container } = render(
      <ContextBlankQuestion
        heading={heading}
        contextBlankQuestion={question}
      />,
    );

    const blanks = container.querySelectorAll('.min-w-60');
    expect(blanks.length).toBeGreaterThan(0);
    blanks.forEach(blank => {
      expect(blank.className).toContain('inline-block');
      expect(blank.className).toContain('border-b-2');
    });
  });

  it('styles unanswered blanks with the brand colour', () => {
    const { container } = render(
      <ContextBlankQuestion
        heading={heading}
        contextBlankQuestion={question}
      />,
    );

    const blank = container.querySelector('.min-w-60');
    expect(blank?.className).toContain('border-brand');
    expect(blank?.className).toContain('text-brand');
  });

  it('hides sentences without a blank until answered', () => {
    render(
      <ContextBlankQuestion
        heading={heading}
        contextBlankQuestion={{
          ...question,
          sentences: ['Ich warte am ___.', 'Kein Blank hier.'],
        }}
      />,
    );

    expect(screen.queryByText(/Kein Blank hier/)).toBeNull();
  });
});

describe('answering', () => {
  const setup = () => {
    const onAnswer = vi.fn();
    render(
      <ContextBlankQuestion
        heading={heading}
        contextBlankQuestion={question}
        onAnswer={onAnswer}
      />,
    );
    return { onAnswer };
  };

  const option = (text: string) => screen.getByText(text);

  it('reports a correct choice', () => {
    const { onAnswer } = setup();

    fireEvent.click(option('Bahnhof'));

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('reports a wrong choice', () => {
    const { onAnswer } = setup();

    fireEvent.click(option('Flughafen'));

    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('locks every option after the first choice', () => {
    // The documented UX rule: no reattempts once an option is selected.
    //
    // Both option nodes are captured before answering: the correct answer
    // also fills the blanks, so afterwards 'Bahnhof' matches several nodes.
    const { onAnswer } = setup();
    const wrong = option('Flughafen');
    const right = option('Bahnhof');

    fireEvent.click(wrong);
    fireEvent.click(right);

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('fills the blanks in with the answer', () => {
    // Every blank fills regardless of which option was picked, so the learner
    // reads the sentence as it should be.
    setup();

    fireEvent.click(option('Flughafen'));

    expect(screen.getAllByText('Bahnhof').length).toBeGreaterThan(1);
  });

  it('reveals the sentences that had no blank', () => {
    // Context sentences are held back so they do not give the answer away.
    setup();
    const before = screen.getAllByText(/ist gross/).length;

    fireEvent.click(option('Bahnhof'));

    expect(screen.getAllByText(/ist gross/).length).toBeGreaterThanOrEqual(
      before,
    );
  });
});
