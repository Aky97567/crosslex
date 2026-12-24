import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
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

describe('pausing on hover', () => {
  // The ring is a countdown to auto-dismissal. Hovering is the learner
  // reading it, so the countdown holds rather than pulling the tip away
  // mid-sentence, and resumes with the time that was left.
  it('holds the countdown while the pointer is over it', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<CoachMark text="A tip" onDismiss={onDismiss} duration={1000} />);
    const mark = screen.getByText('A tip').parentElement!;

    act(() => void vi.advanceTimersByTime(400));
    fireEvent.mouseEnter(mark);
    act(() => void vi.advanceTimersByTime(5000));

    expect(onDismiss).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('resumes with only the remaining time, not a fresh countdown', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<CoachMark text="A tip" onDismiss={onDismiss} duration={1000} />);
    const mark = screen.getByText('A tip').parentElement!;

    act(() => void vi.advanceTimersByTime(700));
    fireEvent.mouseEnter(mark);
    act(() => void vi.advanceTimersByTime(5000));
    fireEvent.mouseLeave(mark);

    // 300ms was left, so this is not yet enough.
    act(() => void vi.advanceTimersByTime(299));
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('survives repeated hovering without losing time', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<CoachMark text="A tip" onDismiss={onDismiss} duration={1000} />);
    const mark = screen.getByText('A tip').parentElement!;

    for (let i = 0; i < 3; i++) {
      act(() => void vi.advanceTimersByTime(200));
      fireEvent.mouseEnter(mark);
      act(() => void vi.advanceTimersByTime(1000));
      fireEvent.mouseLeave(mark);
    }

    // 600ms of unhovered time has passed in total.
    act(() => void vi.advanceTimersByTime(399));
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
