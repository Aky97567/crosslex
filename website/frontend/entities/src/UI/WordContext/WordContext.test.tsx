import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WordContext } from './WordContext';

afterEach(cleanup);

const heading = { text: 'In context' };

describe('WordContext', () => {
  it('renders one line per sentence', () => {
    // Sentences are explicit rather than split on punctuation, which would
    // break on German ordinal dates like "30. April".
    render(
      <WordContext
        heading={heading}
        paragraphWithUsage={['Erste Satz.', 'Zweite Satz.']}
      />,
    );

    expect(screen.getByText('Erste Satz.')).toBeTruthy();
    expect(screen.getByText('Zweite Satz.')).toBeTruthy();
  });

  it('highlights the annotated occurrences of the word', () => {
    // {{...}} marks the word in any of its forms; the marked segment is what
    // makes the usage visible at a glance.
    render(
      <WordContext
        heading={heading}
        paragraphWithUsage={['Die {{Wohnung}} ist gross.']}
      />,
    );

    const marked = screen.getByText('Wohnung');

    expect(marked.tagName).toBe('SPAN');
    expect(marked.className).toContain('font-semibold');
  });

  it('leaves unannotated text unmarked', () => {
    render(
      <WordContext
        heading={heading}
        paragraphWithUsage={['Die {{Wohnung}} ist gross.']}
      />,
    );

    expect(screen.getByText(/ist gross/).tagName).not.toBe('SPAN');
  });

  it('renders nothing when there are no sentences', () => {
    const { container } = render(
      <WordContext heading={heading} paragraphWithUsage={[]} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('offers a close control when asked', () => {
    const onClose = vi.fn();

    render(
      <WordContext
        heading={heading}
        paragraphWithUsage={['Ein Satz.']}
        needClose
        onClose={onClose}
      />,
    );
    screen.getByRole('button', { name: 'Close' }).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
