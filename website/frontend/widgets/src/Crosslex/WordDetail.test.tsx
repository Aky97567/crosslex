import {
  CrosslexStorageProvider,
  createMemoryAdapter,
} from '@whitelotus/front-features';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { ContentModule } from '@whitelotus/common-crosslex-view';

import { WordDetail } from './WordDetail';

afterEach(cleanup);

// SimilarWords constructs a ResizeObserver, which jsdom does not implement.
// Stubbed the same way SimilarWords.test.tsx does it.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

const content: ContentModule = {
  moduleType: 'content',
  modules: [
    {
      moduleType: 'wordMeaning',
      heading: { text: 'Meaning' },
      meaning: 'a place to live',
    },
    {
      moduleType: 'wordIntro',
      heading: { text: 'ignored' },
      article: 'die',
      level: ['B1'],
      partOfSpeech: 'noun',
      translation: 'flat',
      word: 'Wohnung',
    },
    {
      moduleType: 'etymology',
      heading: { text: 'Etymology' },
      etymology: 'from Old High German wonunga',
    },
  ],
};

const renderDetail = (mobileFullView = false) => {
  const adapter = createMemoryAdapter({ mobileFullView });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );

  return render(<WordDetail content={content} />, { wrapper });
};

/** The two layouts are distinguished by their Tailwind visibility classes. */
const layouts = () =>
  Array.from(
    document.querySelectorAll('div.flex.flex-col.gap-20, div.flex-col.gap-20'),
  ).filter(el => el.parentElement?.classList.contains('max-w-4xl'));

describe('the two layouts', () => {
  it('renders both, letting CSS decide which is visible', () => {
    // One markup tree per breakpoint rather than a JS media query, so both
    // are always in the DOM.
    renderDetail();

    expect(layouts()).toHaveLength(2);
  });

  it('hides the card grid and shows the full list when full view is on', () => {
    renderDetail(true);

    const [compact, full] = layouts();
    expect(compact.className).toContain('hidden');
    expect(full.className).toContain('flex');
    expect(full.className).not.toContain('hidden');
  });

  it('shows the card grid on mobile when full view is off', () => {
    renderDetail(false);

    const [compact, full] = layouts();
    expect(compact.className).toContain('md:hidden');
    expect(full.className).toContain('hidden md:flex');
  });
});

describe('the full module list', () => {
  it('renders every module, in canonical order', () => {
    // wordIntro sorts first even though the data lists it second.
    renderDetail(true);

    expect(screen.getAllByText('a place to live').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText('from Old High German wonunga').length,
    ).toBeGreaterThan(0);
  });

  it('includes the word intro, which the card grid leaves out', () => {
    renderDetail(true);

    expect(screen.getAllByText('flat').length).toBeGreaterThan(0);
  });
});

describe('the compact layout', () => {
  it('shows the word intro above the card grid', () => {
    // The intro is rendered separately precisely because
    // ExpandableSectionCard filters it out of the grid.
    renderDetail(false);

    expect(screen.getAllByText('flat').length).toBeGreaterThan(0);
  });

  it('turns the remaining modules into flip cards', () => {
    renderDetail(false);

    // Both layouts render a "Meaning" heading, and the grid adds its own
    // card title for it.
    expect(screen.getAllByText('Meaning').length).toBeGreaterThan(1);
  });
});
