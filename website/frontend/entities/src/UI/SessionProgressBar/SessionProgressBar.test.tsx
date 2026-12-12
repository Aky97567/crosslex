import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SessionProgressBar } from './SessionProgressBar';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx for the full explanation.
afterEach(cleanup);

describe('SessionProgressBar', () => {
  it('formats elapsed and total time as m:ss', () => {
    render(<SessionProgressBar elapsed={65_000} durationMs={600_000} />);

    expect(screen.getByText('1:05')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();
  });

  it('pads seconds below ten', () => {
    render(<SessionProgressBar elapsed={5_000} durationMs={60_000} />);

    expect(screen.getByText('0:05')).toBeTruthy();
  });

  it('clamps negative elapsed to zero', () => {
    render(<SessionProgressBar elapsed={-5_000} durationMs={60_000} />);

    expect(screen.getByText('0:00')).toBeTruthy();
  });

  it('renders the track as a pill via rounded-full', () => {
    const { container } = render(
      <SessionProgressBar elapsed={0} durationMs={60_000} />,
    );

    const track = container.querySelector('.bg-bg-l2');
    expect(track).toBeTruthy();
    expect(track?.className).toContain('rounded-full');
    expect(track?.className).toContain('h-6');
    expect(track?.className).toContain('overflow-hidden');
  });

  it('sets the fill width from elapsed over duration', () => {
    const { container } = render(
      <SessionProgressBar elapsed={30_000} durationMs={60_000} />,
    );

    const fill = container.querySelector('.bg-brand') as HTMLElement | null;
    expect(fill?.style.width).toBe('50%');
  });

  it('caps the fill at 100% when elapsed exceeds duration', () => {
    const { container } = render(
      <SessionProgressBar elapsed={120_000} durationMs={60_000} />,
    );

    const fill = container.querySelector('.bg-brand') as HTMLElement | null;
    expect(fill?.style.width).toBe('100%');
  });
});
