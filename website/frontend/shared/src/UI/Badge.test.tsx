import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Badge } from './Badge';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See Card.test.tsx for the full explanation.
afterEach(cleanup);

describe('Badge', () => {
  it('renders its content', () => {
    render(<Badge>Wohnung</Badge>);

    expect(screen.getByText('Wohnung')).toBeTruthy();
  });

  it('is light by default', () => {
    render(<Badge>Wohnung</Badge>);

    expect(screen.getByText('Wohnung').className).toContain('bg-bg-l2');
  });

  it('takes a dark variant for use on a light surface', () => {
    render(<Badge variant="dark">Latest</Badge>);

    const el = screen.getByText('Latest');
    expect(el.className).toContain('bg-brand');
    expect(el.className).not.toContain('bg-bg-l2');
  });

  it('keeps its shared shape across variants', () => {
    render(
      <>
        <Badge>one</Badge>
        <Badge variant="dark">two</Badge>
      </>,
    );

    for (const text of ['one', 'two']) {
      expect(screen.getByText(text).className).toContain('rounded-md');
    }
  });
});
