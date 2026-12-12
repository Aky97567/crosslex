import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CoachMark } from './CoachMark';

// This repo runs Vitest with globals: false (test files import describe/it/
// expect explicitly), so Testing Library's automatic afterEach cleanup never
// registers — it hooks a global afterEach. Without this, DOM from one test
// leaks into the next and getByText finds duplicates.
afterEach(cleanup);

describe('CoachMark', () => {
  it('renders the tip text', () => {
    render(<CoachMark text="Swipe to continue" onDismiss={() => {}} />);

    expect(screen.getByText('Swipe to continue')).toBeTruthy();
  });

  it('exposes a labelled dismiss button', () => {
    render(<CoachMark text="Swipe to continue" onDismiss={() => {}} />);

    expect(screen.getByLabelText('Dismiss tip')).toBeTruthy();
  });

  it('calls onDismiss when the button is clicked', () => {
    const onDismiss = vi.fn();
    render(<CoachMark text="Swipe to continue" onDismiss={onDismiss} />);

    fireEvent.click(screen.getByLabelText('Dismiss tip'));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders the close glyph with leading-none', () => {
    render(<CoachMark text="Swipe to continue" onDismiss={() => {}} />);

    const glyph = screen.getByText('×');
    expect(glyph.className).toContain('leading-none');
    expect(glyph.className).toContain('font-bold');
  });

  it('fires onDismiss when the duration elapses', () => {
    vi.useFakeTimers();
    try {
      const onDismiss = vi.fn();
      render(
        <CoachMark
          text="Swipe to continue"
          duration={5000}
          onDismiss={onDismiss}
        />,
      );

      expect(onDismiss).not.toHaveBeenCalled();
      vi.advanceTimersByTime(5000);
      expect(onDismiss).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
