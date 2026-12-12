import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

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
