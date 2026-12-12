import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Card } from './Card';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See CoachMark.test.tsx for the full explanation.
afterEach(cleanup);

describe('Card', () => {
  it('renders its children', () => {
    render(
      <Card heading={{ text: 'Meaning' }}>
        <p>Body copy</p>
      </Card>,
    );

    expect(screen.getByText('Body copy')).toBeTruthy();
    expect(screen.getByText('Meaning')).toBeTruthy();
  });

  it('renders no close button by default', () => {
    render(
      <Card heading={{ text: 'Meaning' }}>
        <p>Body copy</p>
      </Card>,
    );

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders a close button and calls onClose when needClose is set', () => {
    const onClose = vi.fn();
    render(
      <Card heading={{ text: 'Meaning' }} needClose onClose={onClose}>
        <p>Body copy</p>
      </Card>,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // NOTE: `focus:outline-none` is asserted deliberately. On Tailwind v3 it
  // compiles to `outline: 2px solid transparent`, which stays visible in
  // forced-colors/high-contrast mode. Tailwind v4 changes that same class to
  // `outline-style: none`, which actually removes the ring — so the v4
  // migration must rewrite this to `focus:outline-hidden` to preserve the
  // behaviour. If this assertion fails, check it was changed to
  // `outline-hidden` and not simply dropped.
  it('keeps a focus-visible outline on the close button', () => {
    render(
      <Card heading={{ text: 'Meaning' }} needClose onClose={() => {}}>
        <p>Body copy</p>
      </Card>,
    );

    expect(screen.getByRole('button').className).toContain(
      'focus:outline-none',
    );
  });

  it('renders the shell with the project radius and shadow', () => {
    const { container } = render(
      <Card heading={{ text: 'Meaning' }}>
        <p>Body copy</p>
      </Card>,
    );

    const shell = container.firstElementChild;
    expect(shell?.className).toContain('rounded-lg');
    expect(shell?.className).toContain('shadow-lg');
    expect(shell?.className).toContain('border-brand');
  });

  it('fades content out when showContent is false', () => {
    render(
      <Card heading={{ text: 'Meaning' }} showContent={false}>
        <p>Body copy</p>
      </Card>,
    );

    expect(screen.getByText('Body copy').parentElement?.className).toContain(
      'opacity-0',
    );
  });
});
