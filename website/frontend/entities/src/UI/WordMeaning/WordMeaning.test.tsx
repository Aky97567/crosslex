import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WordMeaning } from './WordMeaning';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx for the full explanation.
afterEach(cleanup);

const heading = { text: 'Meaning' };

describe('WordMeaning', () => {
  it('shows the heading and the meaning', () => {
    render(<WordMeaning heading={heading} meaning="a place to live" />);

    expect(screen.getByText('Meaning')).toBeTruthy();
    expect(screen.getByText('a place to live')).toBeTruthy();
  });

  it('renders without a close control by default', () => {
    render(<WordMeaning heading={heading} meaning="a place to live" />);

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('offers a close control when the parent asks for one', () => {
    const onClose = vi.fn();

    render(
      <WordMeaning
        heading={heading}
        meaning="a place to live"
        needClose
        onClose={onClose}
      />,
    );
    screen.getByRole('button', { name: 'Close' }).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('fades its body out while the flip card is still expanding', () => {
    // showContent cross-fades rather than mounting, so the body is present
    // either way and the opacity is what changes.
    render(
      <WordMeaning
        heading={heading}
        meaning="a place to live"
        showContent={false}
      />,
    );

    const body = screen
      .getByText('a place to live')
      .closest('[class*="transition-opacity"]');

    expect(body?.className).toContain('opacity-0');
  });
});
