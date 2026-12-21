import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import type { ContentModules } from '@whitelotus/common-crosslex-view';

import { renderContentModule } from './renderContentModule';

afterEach(cleanup);

// jsdom implements no layout engine and therefore no ResizeObserver, which
// SimilarWords constructs to re-measure its word column. Stubbed the same way
// SimilarWords.test.tsx does it.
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

const heading = (text: string) => ({ text });

// One module of every type in the union. The switch in resolveModule is
// exhaustive over ContentModules, and a missing case returns undefined rather
// than failing to compile once a new module type is added with a default arm —
// so every arm is worth pinning.
const modules: Record<ContentModules['moduleType'], ContentModules> = {
  wordIntro: {
    moduleType: 'wordIntro',
    heading: heading('Wohnung'),
    article: 'die',
    level: ['B1'],
    partOfSpeech: 'noun',
    translation: 'flat',
    word: 'Wohnung',
  },
  wordMeaning: {
    moduleType: 'wordMeaning',
    heading: heading('Meaning'),
    meaning: 'a place to live',
  },
  wordContext: {
    moduleType: 'wordContext',
    heading: heading('In context'),
    paragraphWithUsage: ['Die {{Wohnung}} ist gross.'],
  },
  comparison: {
    moduleType: 'comparison',
    heading: heading('Comparison'),
    positivPredicativ: 'gross',
    positivAttributiv: 'grosse',
    komparativPredicativ: 'groesser',
    komparativAttributiv: 'groessere',
    superlativPredicativ: 'am groessten',
    superlativAttributiv: 'groesste',
  },
  meaningGuessQuestion: {
    moduleType: 'meaningGuessQuestion',
    heading: heading('Guess the meaning'),
    meaningBestGuessQuestion: {
      question: 'What does Wohnung mean?',
      options: [
        { text: 'flat', isCorrect: true },
        { text: 'car', isCorrect: false },
      ],
    },
  },
  etymology: {
    moduleType: 'etymology',
    heading: heading('Etymology'),
    etymology: 'from Old High German wonunga',
  },
  similarWords: {
    moduleType: 'similarWords',
    heading: heading('Similar words'),
    similarWords: [
      {
        word: 'Haus',
        article: 'das',
        translation: 'house',
        similarityScore: 3,
      },
    ],
  },
  mnemonics: {
    moduleType: 'mnemonics',
    heading: heading('Mnemonics'),
    mnemonics: [{ id: 1, content: 'a memory hook' }],
  },
  wordShowcase: {
    moduleType: 'wordShowcase',
    heading: heading('Showcase'),
    wordShowcaseUrl: 'https://example.test/wohnung.png',
  },
};

// wordIntro is the exception: it ignores the heading it is given and builds
// one from the word itself, so it gets its own assertion below.
const headed = (Object.keys(modules) as ContentModules['moduleType'][]).filter(
  type => type !== 'wordIntro',
);

describe('every module type resolves to a component', () => {
  test.each(headed)('%s renders with its heading', type => {
    render(renderContentModule({ module: modules[type] }));

    expect(screen.getByText(modules[type].heading.text)).toBeDefined();
  });

  test('wordIntro renders the word and its translation', () => {
    // It derives its own heading from displayName ?? word, so the heading
    // passed in the module is deliberately unused.
    render(renderContentModule({ module: modules.wordIntro }));

    expect(screen.getByText('flat')).toBeDefined();
  });
});

describe('the close affordance', () => {
  test('is absent unless the caller asks for it', () => {
    render(renderContentModule({ module: modules.wordMeaning }));

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  test("is wired to the caller's handler when requested", () => {
    const onClose = vi.fn();

    render(
      renderContentModule({
        module: modules.wordMeaning,
        needClose: true,
        onClose,
      }),
    );
    screen.getByRole('button', { name: 'Close' }).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('is never offered on a word introduction', () => {
    // wordIntro is the one arm that drops closeProps: it is the subject of
    // the page rather than a panel over it, so there is nothing to close.
    const onClose = vi.fn();

    render(
      renderContentModule({
        module: modules.wordIntro,
        needClose: true,
        onClose,
      }),
    );

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });
});
