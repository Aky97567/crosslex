import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MeaningGuessQuestion } from './MeaningGuessQuestion';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as BadgeIcon.test.tsx.
afterEach(cleanup);

const heading = { text: 'Guess the meaning' };

const question = {
  question: 'What does "die Wohnung" mean?',
  options: [
    { text: 'flat', isCorrect: true },
    { text: 'warning', isCorrect: false },
    { text: 'weekend', isCorrect: false },
  ],
};

const renderQuestion = (onAnswer = vi.fn()) => {
  render(
    <MeaningGuessQuestion
      heading={heading}
      meaningBestGuessQuestion={question}
      onAnswer={onAnswer}
    />,
  );
  return onAnswer;
};

describe('rendering', () => {
  it('shows the question and every option', () => {
    renderQuestion();

    expect(screen.getByText('What does "die Wohnung" mean?')).toBeTruthy();
    expect(screen.getByText('flat')).toBeTruthy();
    expect(screen.getByText('warning')).toBeTruthy();
    expect(screen.getByText('weekend')).toBeTruthy();
  });
});

describe('answering', () => {
  it('reports a correct choice', () => {
    const onAnswer = renderQuestion();

    fireEvent.click(screen.getByText('flat'));

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('reports a wrong choice', () => {
    const onAnswer = renderQuestion();

    fireEvent.click(screen.getByText('warning'));

    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('accepts only the first answer, however many times you click', () => {
    // The exercise log is append-only and drives every metric, so a second
    // click must not produce a second event — that would double-count one
    // attempt and skew accuracy for the word.
    const onAnswer = renderQuestion();

    fireEvent.click(screen.getByText('warning'));
    fireEvent.click(screen.getByText('flat'));
    fireEvent.click(screen.getByText('weekend'));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('reveals the correct option after a wrong answer', () => {
    // Being told you were wrong without being shown the right answer leaves
    // nothing to learn from.
    renderQuestion();

    fireEvent.click(screen.getByText('warning'));

    const correct = screen.getByText('flat').closest('div');
    expect(correct?.className).toContain('bg-color2');
  });

  it('dims the options that were not the answer', () => {
    renderQuestion();

    fireEvent.click(screen.getByText('warning'));

    const other = screen.getByText('weekend').closest('div');
    expect(other?.className).toContain('opacity-40');
  });

  it('stops offering a pointer cursor once answered', () => {
    renderQuestion();
    const option = screen.getByText('weekend').closest('div');
    expect(option?.className).toContain('cursor-pointer');

    fireEvent.click(screen.getByText('flat'));

    expect(screen.getByText('weekend').closest('div')?.className).toContain(
      'cursor-default',
    );
  });
});

describe('close affordance', () => {
  it('is absent unless asked for', () => {
    renderQuestion();

    expect(screen.queryByLabelText(/close/i)).toBeNull();
  });

  it('calls onClose when requested and clicked', () => {
    const onClose = vi.fn();
    render(
      <MeaningGuessQuestion
        heading={heading}
        meaningBestGuessQuestion={question}
        needClose
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByLabelText(/close/i));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
