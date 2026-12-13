import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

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
