import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { TabbedCarousel } from './index';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx in front-entities for the explanation.
afterEach(cleanup);

// jsdom implements no scrolling, so Element.scrollTo is simply absent and the
// tab-click handler throws on it. Stub it rather than guard in the component.
beforeAll(() => {
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
  }
});

const renderCarousel = () =>
  render(
    <TabbedCarousel tabs={['Meaning', 'Context', 'Etymology']}>
      <p>Meaning panel</p>
      <p>Context panel</p>
      <p>Etymology panel</p>
    </TabbedCarousel>,
  );

describe('TabbedCarousel', () => {
  it('renders one button per tab', () => {
    renderCarousel();

    expect(screen.getByText('Meaning')).toBeTruthy();
    expect(screen.getByText('Context')).toBeTruthy();
    expect(screen.getByText('Etymology')).toBeTruthy();
  });

  it('mounts only the active panel, not all of them', () => {
    renderCarousel();

    expect(screen.getByText('Meaning panel')).toBeTruthy();
    expect(screen.queryByText('Context panel')).toBeNull();
    expect(screen.queryByText('Etymology panel')).toBeNull();
  });

  it('marks the first tab active on mount', () => {
    renderCarousel();

    expect(screen.getByText('Meaning').className).toContain('bg-brand');
    expect(screen.getByText('Context').className).toContain('bg-brand-2');
  });

  it('swaps the mounted panel on tab click', () => {
    renderCarousel();

    fireEvent.click(screen.getByText('Context'));

    expect(screen.getByText('Context panel')).toBeTruthy();
    expect(screen.queryByText('Meaning panel')).toBeNull();
  });

  it('moves the active styling on tab click', () => {
    renderCarousel();

    fireEvent.click(screen.getByText('Context'));

    expect(screen.getByText('Context').className).toContain('border-text');
    expect(screen.getByText('Meaning').className).toContain('bg-brand-2');
  });

  it('hides the tab strip scrollbar via the shared utility', () => {
    const { container } = renderCarousel();

    expect(container.querySelector('.scrollbar-hidden')).toBeTruthy();
  });

  // NOTE: `flex-shrink-0` is asserted deliberately. Tailwind v4 lists it as
  // removed in favour of `shrink-0`, so the v4 migration is expected to
  // rewrite these. If this assertion fails, confirm it became `shrink-0`
  // rather than being dropped.
  it('stops tab buttons from shrinking', () => {
    renderCarousel();

    expect(screen.getByText('Meaning').className).toContain('flex-shrink-0');
  });
});
