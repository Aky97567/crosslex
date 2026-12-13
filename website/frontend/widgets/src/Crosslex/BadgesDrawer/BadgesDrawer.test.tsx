import {
  CrosslexStorageProvider,
  createMemoryAdapter,
} from '@whitelotus/front-features';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { BadgesDrawer } from './BadgesDrawer';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx in front-entities for the explanation.
afterEach(cleanup);

// BadgesDrawer reads streak state through useCrosslexStorage, so it needs the
// provider. The in-memory adapter keeps this off localStorage entirely.
const withStorage = (ui: ReactNode) =>
  render(
    <CrosslexStorageProvider adapter={createMemoryAdapter()}>
      {ui}
    </CrosslexStorageProvider>,
  );

describe('BadgesDrawer', () => {
  it('renders the drawer title', () => {
    withStorage(<BadgesDrawer isOpen onClose={() => {}} />);

    expect(screen.getByText('Badges')).toBeTruthy();
  });

  it('prompts to earn badges when none are earned', () => {
    withStorage(<BadgesDrawer isOpen onClose={() => {}} />);

    expect(screen.getByText('Complete sessions to earn badges.')).toBeTruthy();
  });

  it('calls onClose from the header button', () => {
    const onClose = vi.fn();
    withStorage(<BadgesDrawer isOpen onClose={onClose} />);

    fireEvent.click(screen.getByLabelText('Close badges'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders the close glyph with leading-none', () => {
    withStorage(<BadgesDrawer isOpen onClose={() => {}} />);

    const button = screen.getByLabelText('Close badges');
    expect(button.className).toContain('leading-none');
    expect(button.className).toContain('text-sm');
  });

  it('slides the panel in when open and out when closed', () => {
    const { container, unmount } = withStorage(
      <BadgesDrawer isOpen onClose={() => {}} />,
    );
    expect(container.innerHTML).toContain('translate-x-0');
    unmount();

    const closed = withStorage(
      <BadgesDrawer isOpen={false} onClose={() => {}} />,
    );
    expect(closed.container.innerHTML).toContain('translate-x-full');
  });

  it('renders the dimming scrim only when open', () => {
    const { container, unmount } = withStorage(
      <BadgesDrawer isOpen onClose={() => {}} />,
    );
    expect(container.querySelector('.bg-dark')).toBeTruthy();
    unmount();

    const closed = withStorage(
      <BadgesDrawer isOpen={false} onClose={() => {}} />,
    );
    expect(closed.container.querySelector('.bg-dark')).toBeNull();
  });
});
