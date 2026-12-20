import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { AutoAdvanceDialog } from './AutoAdvanceDialog';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as Card.test.tsx.
afterEach(cleanup);

const BOX_WIDTH = 400;
const BOX_HEIGHT = 200;

let offsetWidth: PropertyDescriptor | undefined;
let offsetHeight: PropertyDescriptor | undefined;

beforeAll(() => {
  // The component measures the dialog to size the traced ring. jsdom has no
  // layout engine, so offsetWidth/Height are 0 and ResizeObserver does not
  // exist at all — both stubbed here rather than guarded in the component,
  // matching how SimilarWords.test.tsx handles ResizeObserver.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  offsetWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetWidth',
  );
  offsetHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetHeight',
  );
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    value: BOX_WIDTH,
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    value: BOX_HEIGHT,
  });
});

afterAll(() => {
  if (offsetWidth)
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidth);
  if (offsetHeight)
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', offsetHeight);
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const props = {
  message: 'Correct — moving on',
  buttonLabel: 'Next →',
  seconds: 4,
  variant: 'correct' as const,
};

const renderDialog = (
  overrides: Partial<typeof props> = {},
  onAdvance = vi.fn(),
) => {
  const result = render(
    <AutoAdvanceDialog {...props} {...overrides} onAdvance={onAdvance} />,
  );
  return { ...result, onAdvance };
};

describe('rendering', () => {
  it('shows the message and the button label', () => {
    renderDialog();

    expect(screen.getByText('Correct — moving on')).toBeTruthy();
    expect(screen.getByText('Next →')).toBeTruthy();
  });

  it('hides the countdown ring from assistive technology', () => {
    // The ring conveys the same information as the visible countdown; read
    // aloud it would just be noise.
    const { container } = renderDialog();

    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('starts with the ring fully undrawn', () => {
    // strokeDashoffset 100 against pathLength 100 means nothing is traced
    // yet; the animation walks it down to 0.
    const { container } = renderDialog();
    const path = container.querySelector('path');

    expect(path?.getAttribute('stroke-dashoffset')).toBe('100');
    expect(path?.getAttribute('pathLength')).toBe('100');
  });
});

describe('variant', () => {
  it('traces green for a correct answer', () => {
    const { container } = renderDialog({ variant: 'correct' });

    expect(container.querySelector('path')?.getAttribute('stroke')).toBe(
      '#059669',
    );
  });

  it('traces red for a wrong answer', () => {
    const { container } = renderDialog({ variant: 'wrong' });

    expect(container.querySelector('path')?.getAttribute('stroke')).toBe(
      '#DC2626',
    );
  });
});

describe('advancing', () => {
  it('advances by itself once the countdown elapses', () => {
    const { onAdvance } = renderDialog({ seconds: 4 });

    expect(onAdvance).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(4000));

    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('does not advance early', () => {
    const { onAdvance } = renderDialog({ seconds: 4 });

    act(() => void vi.advanceTimersByTime(3999));

    expect(onAdvance).not.toHaveBeenCalled();
  });

  it('honours a different duration', () => {
    // Correct and wrong answers use different windows (4s and 8s by
    // default), both configurable down to 0 in Settings.
    const { onAdvance } = renderDialog({ seconds: 8 });

    act(() => void vi.advanceTimersByTime(4000));
    expect(onAdvance).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(4000));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('advances immediately when the button is pressed', () => {
    const { onAdvance } = renderDialog();

    fireEvent.click(screen.getByText('Next →'));

    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('stops the timer when unmounted', () => {
    // Without the clearTimeout in the effect's cleanup, dismissing the dialog
    // early would still fire an advance a few seconds later — moving the
    // learner off a card they had already left.
    const { onAdvance, unmount } = renderDialog({ seconds: 4 });

    unmount();
    act(() => void vi.advanceTimersByTime(8000));

    expect(onAdvance).not.toHaveBeenCalled();
  });
});

describe('callback identity', () => {
  it('calls the latest onAdvance without restarting the countdown', () => {
    // onAdvanceRef is updated on every render while the timer effect depends
    // only on `seconds`. If the effect depended on onAdvance instead, a
    // parent re-rendering with a fresh closure would restart the countdown
    // each time and the dialog would never advance on its own.
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <AutoAdvanceDialog {...props} seconds={4} onAdvance={first} />,
    );

    act(() => void vi.advanceTimersByTime(2000));
    rerender(<AutoAdvanceDialog {...props} seconds={4} onAdvance={second} />);
    act(() => void vi.advanceTimersByTime(2000));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
