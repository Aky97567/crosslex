import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BadgeIcon } from './BadgeIcon';

// This repo runs Vitest with globals: false (test files import describe/it/
// expect explicitly), so Testing Library's automatic afterEach cleanup never
// registers — it hooks a global afterEach. Without this, DOM from one test
// leaks into the next and getByText finds duplicates.
afterEach(cleanup);

// These assertions pin the rendered class list, not just the text. The point
// is that a change to this component's markup shows up as a failure rather
// than being invisible — there was no component test coverage at all before.
describe('BadgeIcon', () => {
  it('renders the badge name and day count', () => {
    render(<BadgeIcon earned name="One week" days={7} />);

    expect(screen.getByText('One week')).toBeTruthy();
    expect(screen.getByText('7d')).toBeTruthy();
  });

  it('abbreviates day counts at 100 and 1000', () => {
    const { unmount } = render(<BadgeIcon earned name="Century" days={100} />);
    expect(screen.getByText('100')).toBeTruthy();
    unmount();

    render(<BadgeIcon earned name="Millennium" days={1000} />);
    expect(screen.getByText('1k')).toBeTruthy();
  });

  it('renders the medallion as a circle via rounded-full', () => {
    render(<BadgeIcon earned name="One week" days={7} />);

    const medallion = screen.getByText('7d');
    expect(medallion.className).toContain('rounded-full');
    // `size-60`, not `w-60 h-60`: oxlint-tailwindcss's enforce-shorthand
    // collapsed the pair, which is the same CSS. Asserted as the shorthand so
    // this pins what the component actually renders.
    expect(medallion.className).toContain('size-60');
  });

  it('dims the whole badge when not earned', () => {
    const { container } = render(
      <BadgeIcon earned={false} name="One week" days={7} />,
    );

    expect(container.firstElementChild?.className).toContain('opacity-30');
    expect(screen.getByText('7d').className).toContain('bg-transparent');
  });

  it('highlights the medallion when earned', () => {
    const { container } = render(<BadgeIcon earned name="One week" days={7} />);

    expect(container.firstElementChild?.className).toContain('opacity-100');
    expect(screen.getByText('7d').className).toContain('bg-brand');
  });
});
