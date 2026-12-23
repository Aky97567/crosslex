import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Comparison } from './Comparison';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See BadgeIcon.test.tsx for the full explanation.
afterEach(cleanup);

const forms = {
  positivPredicativ: 'Das Haus ist {{gross}}.',
  positivAttributiv: 'Das {{grosse}} Haus.',
  komparativPredicativ: 'Das Haus ist {{groesser}}.',
  komparativAttributiv: 'Das {{groessere}} Haus.',
  superlativPredicativ: 'Das Haus ist am {{groessten}}.',
  superlativAttributiv: 'Das {{groesste}} Haus.',
};

describe('Comparison', () => {
  it('labels all six grammatical forms', () => {
    // Predicative and attributive for each of the three degrees: the whole
    // point of the module is that the learner sees them side by side.
    render(<Comparison heading={{ text: 'Comparison' }} {...forms} />);

    for (const label of [
      'Positiv (prädikativ)',
      'Positiv (attributiv)',
      'Komparativ (prädikativ)',
      'Komparativ (attributiv)',
      'Superlativ (prädikativ)',
      'Superlativ (attributiv)',
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it('renders each form in the order the module declares', () => {
    render(<Comparison heading={{ text: 'Comparison' }} {...forms} />);

    const labels = screen
      .getAllByText(/^(Positiv|Komparativ|Superlativ) \(/)
      .map(el => el.textContent);

    expect(labels).toEqual([
      'Positiv (prädikativ)',
      'Positiv (attributiv)',
      'Komparativ (prädikativ)',
      'Komparativ (attributiv)',
      'Superlativ (prädikativ)',
      'Superlativ (attributiv)',
    ]);
  });

  it('highlights the annotated form inside each sentence', () => {
    // The annotation is what lets the learner spot the changing word rather
    // than re-reading the whole sentence six times.
    render(<Comparison heading={{ text: 'Comparison' }} {...forms} />);

    const marked = screen.getByText('groesser');

    expect(marked.tagName).toBe('SPAN');
    expect(marked.className).toContain('text-brand');
  });

  it('strips the annotation markers from the rendered text', () => {
    // The {{...}} syntax is a data-file convention, not something a learner
    // should ever see.
    const { container } = render(
      <Comparison heading={{ text: 'Comparison' }} {...forms} />,
    );

    expect(container.textContent).not.toContain('{{');
    expect(container.textContent).not.toContain('}}');
    expect(container.textContent).toContain('Das grosse Haus.');
  });

  it('offers a close control when asked', () => {
    const onClose = vi.fn();

    render(
      <Comparison
        heading={{ text: 'Comparison' }}
        {...forms}
        needClose
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
