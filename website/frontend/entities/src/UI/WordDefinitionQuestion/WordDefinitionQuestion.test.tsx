import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WordDefinitionQuestion } from './WordDefinitionQuestion';
import type { WordDefinitionQuestionData } from './WordDefinitionQuestion';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as BadgeIcon.test.tsx.
afterEach(cleanup);

const heading = { text: 'What does this word mean?' };

const data: WordDefinitionQuestionData = {
  word: 'Wohnung',
  article: 'die',
  options: [
    { text: 'a place someone lives in', isCorrect: true },
    { text: 'a formal complaint', isCorrect: false },
  ],
};

function renderQuestion(
  overrides: Partial<WordDefinitionQuestionData> = {},
  onAnswer = vi.fn(),
) {
  render(
    <WordDefinitionQuestion
      heading={heading}
      wordDefinitionQuestion={{ ...data, ...overrides }}
      onAnswer={onAnswer}
    />,
  );
  return onAnswer;
}

describe('the prompted word', () => {
  it('shows the article with the noun', () => {
    // Gender is half of learning a German noun, so the article is part of
    // the prompt rather than decoration.
    renderQuestion();

    expect(screen.getByText('die Wohnung')).toBeTruthy();
  });

  it('shows a bare word when there is no article', () => {
    // Verbs and adjectives have none, and "undefined Wohnung" would be the
    // failure mode of a naive template.
    renderQuestion({ word: 'beeilen', article: undefined });

    expect(screen.getByText('beeilen')).toBeTruthy();
  });
});

describe('answering', () => {
  it('reports a correct choice', () => {
    const onAnswer = renderQuestion();

    fireEvent.click(screen.getByText('a place someone lives in'));

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('reports a wrong choice', () => {
    const onAnswer = renderQuestion();

    fireEvent.click(screen.getByText('a formal complaint'));

    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('accepts only the first answer', () => {
    // Same reason as the other exercise types: one attempt must produce one
    // appended event, or the word's accuracy is wrong.
    const onAnswer = renderQuestion();

    fireEvent.click(screen.getByText('a formal complaint'));
    fireEvent.click(screen.getByText('a place someone lives in'));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('reveals the correct option after a wrong answer', () => {
    renderQuestion();

    fireEvent.click(screen.getByText('a formal complaint'));

    const correct = screen.getByText('a place someone lives in').closest('div');
    expect(correct?.className).toContain('bg-color2');
  });

  it('marks the chosen wrong option differently from the merely unchosen', () => {
    renderQuestion({
      options: [
        { text: 'right', isCorrect: true },
        { text: 'chosen wrong', isCorrect: false },
        { text: 'unchosen wrong', isCorrect: false },
      ],
    });

    fireEvent.click(screen.getByText('chosen wrong'));

    expect(
      screen.getByText('chosen wrong').closest('div')?.className,
    ).toContain('bg-color4');
    expect(
      screen.getByText('unchosen wrong').closest('div')?.className,
    ).toContain('opacity-40');
  });
});

describe('close affordance', () => {
  it('calls onClose when requested and clicked', () => {
    const onClose = vi.fn();
    render(
      <WordDefinitionQuestion
        heading={heading}
        wordDefinitionQuestion={data}
        needClose
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByLabelText(/close/i));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
