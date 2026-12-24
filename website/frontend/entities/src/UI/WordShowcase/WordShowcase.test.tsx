import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WordShowcase } from './WordShowcase';

afterEach(cleanup);

const heading = { text: 'Showcase' };

describe('WordShowcase', () => {
  it('links out to the showcase', () => {
    render(
      <WordShowcase
        heading={heading}
        wordShowcaseUrl="https://example.test/w.png"
      />,
    );

    expect(screen.getByRole('link').getAttribute('href')).toBe(
      'https://example.test/w.png',
    );
  });

  it('renders nothing without a URL', () => {
    // The flip-card grid filters these out for the same reason: a card that
    // leads nowhere is worse than no card.
    const { container } = render(<WordShowcase heading={heading} />);

    expect(container.firstChild).toBeNull();
  });

  it('offers a close control when asked', () => {
    const onClose = vi.fn();

    render(
      <WordShowcase
        heading={heading}
        wordShowcaseUrl="https://example.test/w.png"
        needClose
        onClose={onClose}
      />,
    );
    screen.getByRole('button', { name: 'Close' }).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
