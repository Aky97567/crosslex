import type { SimilarWord } from '@whitelotus/common-crosslex-view';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { SimilarWords } from './SimilarWords';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. Same note as BadgeIcon.test.tsx.
afterEach(cleanup);

// jsdom implements no layout engine and therefore no ResizeObserver, which
// this component constructs to re-measure the word column. Stubbed rather
// than guarded in the component, as with Element.scrollTo in
// TabbedCarousel.test.tsx.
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

afterEach(() => {
  document.documentElement.removeAttribute('data-palette');
});

const heading = { text: 'Similar words' };

const word = (
  w: string,
  similarityScore: number,
  article?: string,
): SimilarWord => ({ word: w, similarityScore, article }) as SimilarWord;

const renderWords = (similarWords: SimilarWord[]) =>
  render(<SimilarWords heading={heading} similarWords={similarWords} />);

describe('nothing to show', () => {
  it('renders nothing for an empty list', () => {
    // The early return deliberately sits after every hook — moving it above
    // them would make hook order depend on the prop, and React throws
    // "Rendered more hooks than during the previous render" the moment the
    // list goes from empty to non-empty while mounted.
    const { container } = renderWords([]);

    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when the list is missing entirely', () => {
    const { container } = render(
      <SimilarWords
        heading={heading}
        similarWords={undefined as unknown as SimilarWord[]}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});

describe('word rendering', () => {
  it('joins the article to the word', () => {
    renderWords([word('Wohnung', 4, 'die')]);

    expect(screen.getByText('die Wohnung')).toBeTruthy();
  });

  it('shows a bare word when there is no article', () => {
    // filter(Boolean) is what keeps this from rendering "undefined beeilen".
    renderWords([word('beeilen', 2)]);

    expect(screen.getByText('beeilen')).toBeTruthy();
  });

  it('orders by similarity, strongest first', () => {
    renderWords([word('weak', 1), word('strong', 5), word('middling', 3)]);

    const rendered = screen
      .getAllByText(/weak|strong|middling/)
      .map(el => el.textContent);

    expect(rendered).toEqual(['strong', 'middling', 'weak']);
  });

  it("does not reorder the caller's array", () => {
    // Array.prototype.sort mutates. Sorting the prop in place would silently
    // reorder whatever the parent holds — the word list is reused across
    // renders of the word detail view.
    const input = [word('weak', 1), word('strong', 5)];

    renderWords(input);

    expect(input.map(w => w.word)).toEqual(['weak', 'strong']);
  });

  it('bolds only the strongest matches', () => {
    renderWords([word('veryClose', 4), word('looselyRelated', 2)]);

    expect(screen.getByText('veryClose').style.fontWeight).toBe('bold');
    expect(screen.getByText('looselyRelated').style.fontWeight).toBe('normal');
  });
});

describe('strength indicators', () => {
  it('fills one dot per similarity point, out of five', () => {
    const { container } = renderWords([word('Wohnung', 3)]);

    const dots = Array.from(
      container.querySelectorAll('div[style*="border-radius: 50%"]'),
    ) as HTMLElement[];
    const filled = dots.filter(
      d => d.style.backgroundColor !== 'transparent',
    ).length;

    expect(dots).toHaveLength(5);
    expect(filled).toBe(3);
  });

  it('draws two bar segments per similarity point', () => {
    const { container } = renderWords([word('Wohnung', 4)]);

    const bar = container.querySelector(
      'td.hidden > div',
    ) as HTMLElement | null;

    expect(bar?.children).toHaveLength(8);
  });
});

describe('palette', () => {
  it('colours words even with no palette attribute set', () => {
    // getPaletteColor falls back to 'sober' for an unknown or absent palette,
    // so a missing attribute must not leave the text unstyled.
    renderWords([word('Wohnung', 3)]);

    expect(screen.getByText('Wohnung').style.color).not.toBe('');
  });

  it('changes colour with the active palette', () => {
    renderWords([word('Wohnung', 3)]);
    const sober = screen.getByText('Wohnung').style.color;
    cleanup();

    document.documentElement.setAttribute('data-palette', 'pink');
    renderWords([word('Wohnung', 3)]);

    expect(screen.getByText('Wohnung').style.color).not.toBe(sober);
  });
});

describe('the shared column width', () => {
  it('widens every word to match the widest of them', () => {
    // jsdom has no layout engine, so every element measures 0 wide and the
    // "wider than the current max" branch never runs on its own. Measuring is
    // the whole point of the effect: the words form a column, and a ragged
    // one is what this prevents.
    const widths: Record<string, number> = { Haus: 80, Wohnung: 140 };
    const spy = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        // The measured spans carry the article too, so match on containment
        // rather than on an exact word.
        const text = this.textContent ?? '';
        const key = Object.keys(widths).find(k => text.includes(k));
        const w = key ? widths[key] : 0;
        return {
          width: w,
          height: 0,
          top: 0,
          left: 0,
          right: w,
          bottom: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        } as DOMRect;
      });

    render(
      <SimilarWords
        heading={heading}
        similarWords={[
          {
            word: 'Haus',
            article: 'das',
            translation: 'house',
            similarityScore: 3,
          },
          {
            word: 'Wohnung',
            article: 'die',
            translation: 'flat',
            similarityScore: 4,
          },
        ]}
      />,
    );

    // The widest measurement plus 16px of padding is applied to every word
    // cell, so they line up as a column.
    const sized = Array.from(
      document.querySelectorAll<HTMLElement>('[style*="width"]'),
    ).filter(el => el.style.width.endsWith('px'));

    expect(sized.length).toBeGreaterThan(0);
    // One cell per word at the widest measurement plus 16px of padding. The
    // other inline widths in the tree belong to the strength indicators.
    expect(sized.filter(el => el.style.width === '156px')).toHaveLength(2);

    spy.mockRestore();
  });
});
