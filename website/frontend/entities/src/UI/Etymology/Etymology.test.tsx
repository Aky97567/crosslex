import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Etymology } from './Etymology';

afterEach(cleanup);

const heading = { text: 'Etymology' };

describe('Etymology', () => {
  it('shows the origin of the word', () => {
    render(
      <Etymology heading={heading} etymology="from Old High German wonunga" />,
    );

    expect(screen.getByText('from Old High German wonunga')).toBeTruthy();
  });

  it('renders nothing at all when there is no etymology', () => {
    // Many word files carry the module with an empty string; an empty card
    // with just a heading is worse than no card.
    const { container } = render(<Etymology heading={heading} etymology="" />);

    expect(container.firstChild).toBeNull();
  });

  it('offers a close control when asked', () => {
    const onClose = vi.fn();

    render(
      <Etymology
        heading={heading}
        etymology="from Old High German"
        needClose
        onClose={onClose}
      />,
    );
    screen.getByRole('button', { name: 'Close' }).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
