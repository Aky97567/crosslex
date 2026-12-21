import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ReactElement } from 'react';
import type {
  ContentModule,
  ContentModules,
} from '@whitelotus/common-crosslex-view';

import { ExpandableSectionCard } from './ExpandableSectionCard';
import { CrosslexStorageProvider } from './storage';
import { createMemoryAdapter } from './storage/memoryStorageAdapter';

// globals: false, so Testing Library's auto-cleanup never registers.
afterEach(cleanup);

const heading = (text: string) => ({ text });

const wordIntro = (): ContentModules => ({
  moduleType: 'wordIntro',
  heading: heading('Intro heading'),
  article: 'die',
  level: ['B1'],
  partOfSpeech: 'noun',
  translation: 'flat',
  word: 'Wohnung',
});

const wordMeaning = (meaning = 'a place to live'): ContentModules => ({
  moduleType: 'wordMeaning',
  heading: heading('Meaning'),
  meaning,
});

const etymology = (): ContentModules => ({
  moduleType: 'etymology',
  heading: heading('Etymology'),
  etymology: 'from Old High German wonunga',
});

const mnemonics = (): ContentModules => ({
  moduleType: 'mnemonics',
  heading: heading('Mnemonics'),
  mnemonics: [{ id: 1, content: 'a memory hook' }],
});

const similarWords = (count: number): ContentModules => ({
  moduleType: 'similarWords',
  heading: heading('Similar words'),
  similarWords: Array.from({ length: count }, (_, i) => ({
    word: `wort${i}`,
    article: 'das' as const,
    translation: 'word',
    similarityScore: 3 as const,
  })),
});

const wordShowcase = (url?: string): ContentModules => ({
  moduleType: 'wordShowcase',
  heading: heading('Showcase'),
  ...(url ? { wordShowcaseUrl: url } : {}),
});

const content = (modules: ContentModules[]): ContentModule => ({
  moduleType: 'content',
  modules,
});

const renderCard = (
  modules: ContentModules[],
  {
    animated = false,
    ...props
  }: {
    animated?: boolean;
    closeSignal?: number;
    onClosed?: () => void;
    onOpenChange?: (isOpen: boolean) => void;
  } = {},
) => {
  const adapter = createMemoryAdapter({ flipAnimation: animated });
  const ui = (extra: { closeSignal?: number } = {}): ReactElement => (
    <CrosslexStorageProvider adapter={adapter}>
      <ExpandableSectionCard content={content(modules)} {...props} {...extra} />
    </CrosslexStorageProvider>
  );
  const view = render(ui());
  return {
    ...view,
    rerenderWith: (extra: { closeSignal?: number }) => view.rerender(ui(extra)),
  };
};

// The grid renders only section titles; module bodies live in the expanded
// card, and the close button comes with them. So its presence is the cleanest
// "a section is open" probe.
const openSection = () => screen.queryByRole('button', { name: 'Close' });

// showContent does not mount or unmount anything — it cross-fades the Card
// body — so the opacity class is what has to be asserted.
const bodyOpacity = (text: string) =>
  screen.getByText(text).closest('[class*="transition-opacity"]')?.className ??
  '';

describe('which sections become cards', () => {
  test('renders one card per content module', () => {
    renderCard([wordMeaning(), etymology(), mnemonics()]);

    expect(screen.getByText('Meaning')).toBeDefined();
    expect(screen.getByText('Etymology')).toBeDefined();
    expect(screen.getByText('Mnemonics')).toBeDefined();
  });

  test('orders them canonically, not by the order of the data', () => {
    // sortModulesByDisplayOrder exists precisely so ~470 word files do not
    // each have to arrange their own modules array identically.
    renderCard([mnemonics(), etymology(), wordMeaning()]);

    const titles = screen
      .getAllByText(/^(Meaning|Etymology|Mnemonics)$/)
      .map(el => el.textContent);

    expect(titles).toEqual(['Meaning', 'Etymology', 'Mnemonics']);
  });

  test('leaves out the word introduction', () => {
    // The intro is the card's own subject, already shown above it — a
    // flip-card for it would just repeat the word.
    renderCard([wordIntro(), wordMeaning()]);

    expect(screen.queryByText('Intro heading')).toBeNull();
    expect(screen.getByText('Meaning')).toBeDefined();
  });

  test('leaves out a showcase with no image to show', () => {
    renderCard([wordMeaning(), wordShowcase()]);

    expect(screen.queryByText('Showcase')).toBeNull();
  });

  test('keeps a showcase that has an image', () => {
    renderCard([wordMeaning(), wordShowcase('https://example.test/w.png')]);

    expect(screen.getByText('Showcase')).toBeDefined();
  });

  test('leaves out an empty similar-words list', () => {
    // The module is present in many word files with an empty array; a card
    // leading to a blank panel is worse than no card.
    renderCard([wordMeaning(), similarWords(0)]);

    expect(screen.queryByText('Similar words')).toBeNull();
  });

  test('keeps similar words when there are any', () => {
    renderCard([wordMeaning(), similarWords(2)]);

    expect(screen.getByText('Similar words')).toBeDefined();
  });
});

describe('opening a section with animation off', () => {
  test('opens immediately, with its content already faded in', () => {
    renderCard([wordMeaning('a place to live')]);
    expect(openSection()).toBeNull();

    fireEvent.click(screen.getByText('Meaning'));

    expect(openSection()).not.toBeNull();
    expect(bodyOpacity('a place to live')).toContain('opacity-100');
  });

  test('closes again from the close button', () => {
    renderCard([wordMeaning()]);
    fireEvent.click(screen.getByText('Meaning'));

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(openSection()).toBeNull();
  });

  test('opens the section that was clicked, not the first one', () => {
    renderCard([wordMeaning('the meaning body'), etymology()]);

    fireEvent.click(screen.getByText('Etymology'));

    expect(screen.getByText('from Old High German wonunga')).toBeDefined();
    expect(screen.queryByText('the meaning body')).toBeNull();
  });
});

describe('opening a section with animation on', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('holds the section closed while the flip plays', () => {
    // Two chained 500ms timers: the card flips first, the panel opens second.
    renderCard([wordMeaning('a place to live')], { animated: true });

    fireEvent.click(screen.getByText('Meaning'));
    expect(openSection()).toBeNull();

    act(() => void vi.advanceTimersByTime(499));
    expect(openSection()).toBeNull();

    act(() => void vi.advanceTimersByTime(1));
    expect(openSection()).not.toBeNull();
  });

  test('keeps the content faded out until the expansion finishes', () => {
    renderCard([wordMeaning('a place to live')], { animated: true });
    fireEvent.click(screen.getByText('Meaning'));

    act(() => void vi.advanceTimersByTime(500));
    expect(bodyOpacity('a place to live')).toContain('opacity-0');

    act(() => void vi.advanceTimersByTime(500));
    expect(bodyOpacity('a place to live')).toContain('opacity-100');
  });

  test('positions the expanded card over the one that was clicked', () => {
    // The effect reads the clicked card's rect and pins the expanded card to
    // it before transitioning outward. jsdom reports a zero rect, so the
    // assertion is that the fixed positioning was applied at all.
    renderCard([wordMeaning('a place to live')], { animated: true });

    fireEvent.click(screen.getByText('Meaning'));
    act(() => void vi.advanceTimersByTime(1000));

    const expanded = screen
      .getByText('a place to live')
      .closest('[style*="position"]') as HTMLElement | null;

    expect(expanded?.style.position).toBe('fixed');
  });
});

describe('reporting its open state', () => {
  test('reports closed on mount and open after a click', () => {
    const onOpenChange = vi.fn();
    renderCard([wordMeaning()], { onOpenChange });

    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    fireEvent.click(screen.getByText('Meaning'));

    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  test('reports closed again once the section is dismissed', () => {
    const onOpenChange = vi.fn();
    renderCard([wordMeaning()], { onOpenChange });
    fireEvent.click(screen.getByText('Meaning'));

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});

describe('being closed from outside', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('closes the open section when the signal changes', () => {
    // The parent cannot reach in and close the panel, so it bumps a counter
    // and the card reacts to the change.
    const { rerenderWith } = renderCard([wordMeaning()], { closeSignal: 0 });
    fireEvent.click(screen.getByText('Meaning'));
    expect(openSection()).not.toBeNull();

    act(() => rerenderWith({ closeSignal: 1 }));

    expect(openSection()).toBeNull();
  });

  test('tells the parent once the close has settled', () => {
    // The 50ms delay lets the panel finish closing before the parent acts on
    // it, so the callback is not synchronous with the signal.
    const onClosed = vi.fn();
    const { rerenderWith } = renderCard([wordMeaning()], {
      closeSignal: 0,
      onClosed,
    });

    act(() => rerenderWith({ closeSignal: 1 }));
    expect(onClosed).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(50));
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  test('ignores the initial zero signal', () => {
    // 0 is the "never asked to close" value; treating it as a close would
    // fire onClosed on every mount.
    const onClosed = vi.fn();
    renderCard([wordMeaning()], { closeSignal: 0, onClosed });

    act(() => void vi.advanceTimersByTime(100));

    expect(onClosed).not.toHaveBeenCalled();
  });
});
