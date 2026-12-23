import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { WordIntro } from './WordIntro';

afterEach(cleanup);

const base = {
  heading: { text: 'ignored' },
  article: 'die' as const,
  level: ['B1'] as ('A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2')[],
  partOfSpeech: 'noun',
  translation: 'flat',
  word: 'Wohnung',
};

describe('WordIntro', () => {
  it('leads with the article and the word', () => {
    render(<WordIntro {...base} />);

    expect(screen.getByRole('heading', { name: 'die Wohnung' })).toBeTruthy();
  });

  it('omits the article for a word that has none', () => {
    // Verbs and adjectives carry no article; a stray "null Wohnung" would be
    // the alternative.
    render(<WordIntro {...base} article={null} word="laufen" />);

    expect(screen.getByRole('heading', { name: 'laufen' })).toBeTruthy();
  });

  it('ignores the heading it is handed', () => {
    // It builds its own from displayName ?? word, which is why this is the
    // one module whose heading.text never appears.
    render(<WordIntro {...base} />);

    expect(screen.queryByText('ignored')).toBeNull();
  });

  it('prefers a display name over the raw word', () => {
    // Separable verbs are stored as one token and displayed split, e.g.
    // "an|rufen" stored versus "anrufen" shown.
    render(<WordIntro {...base} word="anrufen" displayName="an|rufen" />);

    expect(screen.getByRole('heading', { name: 'die an|rufen' })).toBeTruthy();
  });

  it('shows the translation and part of speech', () => {
    render(<WordIntro {...base} />);

    expect(screen.getByText('flat')).toBeTruthy();
    expect(screen.getByText(/noun/)).toBeTruthy();
  });

  it('flags a separable verb', () => {
    render(<WordIntro {...base} partOfSpeech="verb" trennbar />);

    expect(screen.getByText('· trennbar')).toBeTruthy();
  });

  it('does not flag a word that is not separable', () => {
    render(<WordIntro {...base} />);

    expect(screen.queryByText('· trennbar')).toBeNull();
  });

  it('shows the representative image, labelled with the word', () => {
    render(
      <WordIntro
        {...base}
        representativeImageUrl="https://example.test/w.png"
      />,
    );

    const img = screen.getByRole('img');
    expect(img.getAttribute('src')).toBe('https://example.test/w.png');
    expect(img.getAttribute('alt')).toBe('Wohnung');
  });

  it('renders no image slot when there is none', () => {
    render(<WordIntro {...base} />);

    expect(screen.queryByRole('img')).toBeNull();
  });

  it('trims leading whitespace from the word', () => {
    // Word data is hand-written; a stray leading space would otherwise push
    // the heading off its alignment.
    render(<WordIntro {...base} word="  Wohnung" />);

    expect(screen.getByRole('heading', { name: 'die Wohnung' })).toBeTruthy();
  });
});
