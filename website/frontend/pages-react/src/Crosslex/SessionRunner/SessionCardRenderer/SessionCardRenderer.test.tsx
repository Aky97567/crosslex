import {
  CrosslexStorageProvider,
  createMemoryAdapter,
} from '@whitelotus/front-features';
import type { RunnerState } from '@whitelotus/front-features';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { SessionCardRenderer } from './SessionCardRenderer';
import type { WordDetailContent } from './SessionCardRenderer';

// This suite renders WordDetail from the front-widgets barrel, which also
// exports StreakMoment — so importing it pulls in lottie-react, and
// lottie-web reaches for a 2D canvas context as it loads. jsdom returns null
// for that, which throws before any test runs. Nothing here renders a Lottie
// animation; the stub just keeps the barrel importable.
vi.mock('lottie-react', () => ({ default: () => null }));

afterEach(cleanup);

// SimilarWords and AutoAdvanceDialog construct ResizeObservers, which jsdom
// does not implement.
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

const wordContent: WordDetailContent = {
  moduleType: 'content',
  modules: [
    {
      moduleType: 'wordIntro',
      heading: { text: 'ignored' },
      article: 'die',
      level: ['B1'],
      partOfSpeech: 'noun',
      translation: 'flat',
      word: 'Wohnung',
    },
  ],
};

const reviewContent: WordDetailContent = {
  moduleType: 'content',
  modules: [
    {
      moduleType: 'wordIntro',
      heading: { text: 'ignored' },
      article: 'der',
      level: ['B1'],
      partOfSpeech: 'noun',
      translation: 'train',
      word: 'Zug',
    },
  ],
};

const runnerState = (overrides: Partial<RunnerState> = {}): RunnerState => ({
  cardKey: 0,
  wordKey: 'wohnung',
  cardType: 'wordIntro',
  exerciseData: null,
  lastIntroducedWordKey: 'wohnung',
  exercisesSinceLastIntro: 0,
  cardsDone: 0,
  correctCount: 0,
  wordsNew: 1,
  wordsReviewed: 0,
  ...overrides,
});

const renderCard = (props: {
  runner?: Partial<RunnerState>;
  wordContent?: WordDetailContent;
  reviewContent?: WordDetailContent | null;
  hardcoreMode?: boolean;
}) => {
  const onAnswer = vi.fn();
  const adapter = createMemoryAdapter();

  render(
    <CrosslexStorageProvider adapter={adapter}>
      <SessionCardRenderer
        runner={runnerState(props.runner)}
        wordContent={'wordContent' in props ? props.wordContent : wordContent}
        reviewContent={props.reviewContent ?? null}
        reviewWordKey={props.reviewContent ? 'zug' : null}
        onAnswer={onAnswer}
        hardcoreMode={props.hardcoreMode}
      />
    </CrosslexStorageProvider>,
  );

  return { onAnswer };
};

describe('a word introduction', () => {
  it('renders the word detail', () => {
    renderCard({ runner: { cardType: 'wordIntro' } });

    expect(screen.getAllByText('flat').length).toBeGreaterThan(0);
  });

  it('renders nothing when the word has no content', () => {
    // A word key with no data file would otherwise render an empty shell.
    const { container } = render(
      <CrosslexStorageProvider adapter={createMemoryAdapter()}>
        <SessionCardRenderer
          runner={runnerState({ cardType: 'wordIntro' })}
          wordContent={undefined}
          reviewContent={null}
          reviewWordKey={null}
          onAnswer={vi.fn()}
        />
      </CrosslexStorageProvider>,
    );

    expect(container.textContent).toBe('');
  });
});

describe('review content', () => {
  it('takes precedence over whatever card is current', () => {
    // The learner asked to re-read the word; the exercise underneath must not
    // show through.
    renderCard({
      runner: {
        cardType: 'meaningGuess',
        exerciseData: {
          cardType: 'meaningGuess',
          data: {
            question: 'What does Wohnung mean?',
            options: [{ text: 'flat', isCorrect: true }],
          },
        },
      },
      reviewContent,
    });

    expect(screen.getAllByText('train').length).toBeGreaterThan(0);
    expect(screen.queryByText('What does Wohnung mean?')).toBeNull();
  });
});

describe('each exercise type renders its own question', () => {
  it('meaningGuess', () => {
    renderCard({
      runner: {
        cardType: 'meaningGuess',
        exerciseData: {
          cardType: 'meaningGuess',
          data: {
            question: 'What does Wohnung mean?',
            options: [
              { text: 'flat', isCorrect: true },
              { text: 'train', isCorrect: false },
            ],
          },
        },
      },
    });

    expect(screen.getByText('Guess the Meaning')).toBeDefined();
    expect(screen.getByText('What does Wohnung mean?')).toBeDefined();
  });

  it('contextBlank', () => {
    renderCard({
      runner: {
        cardType: 'contextBlank',
        exerciseData: {
          cardType: 'contextBlank',
          data: {
            sentences: ['Die ___ ist gross.'],
            fills: ['Wohnung'],
            options: [
              { text: 'Wohnung', isCorrect: true },
              { text: 'Zug', isCorrect: false },
            ],
          },
        },
      },
    });

    expect(screen.getByText('Fill in the Blank')).toBeDefined();
  });

  it('wordDefinition', () => {
    renderCard({
      runner: {
        cardType: 'wordDefinition',
        exerciseData: {
          cardType: 'wordDefinition',
          data: {
            word: 'Wohnung',
            article: 'die',
            options: [
              { text: 'flat', isCorrect: true },
              { text: 'train', isCorrect: false },
            ],
          },
        },
      },
    });

    expect(screen.getByText('What does this mean?')).toBeDefined();
  });

  it('typeTheWord', () => {
    renderCard({
      runner: {
        cardType: 'typeTheWord',
        exerciseData: {
          cardType: 'typeTheWord',
          data: {
            word: 'Wohnung',
            article: 'die',
            translation: 'flat',
          },
        },
      },
    });

    expect(screen.getByText('Type the word')).toBeDefined();
  });
});
