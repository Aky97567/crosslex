import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fireEvent } from '@testing-library/react';

import { WordReadinessStat } from './WordReadinessStat';

afterEach(cleanup);

const props = {
  count: 7,
  label: 'Familiar',
  sublabel: '\u22652 correct',
  active: false,
  onClick: () => {},
};

describe('WordReadinessStat', () => {
  it('leads with the count', () => {
    render(<WordReadinessStat {...props} />);

    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText('Familiar')).toBeTruthy();
    expect(screen.getByText('\u22652 correct')).toBeTruthy();
  });

  it('shows a zero count rather than hiding the bucket', () => {
    // An empty bucket is information: it tells the learner what they have not
    // reached yet.
    render(<WordReadinessStat {...props} count={0} />);

    expect(screen.getByText('0')).toBeTruthy();
  });

  it('reports a tap to the parent', () => {
    const onClick = vi.fn();
    render(<WordReadinessStat {...props} onClick={onClick} />);

    fireEvent.click(screen.getByText('Familiar'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('marks itself as the selected bucket', () => {
    // SelectableCard keys its styling off a data attribute rather than a
    // class, which is what the group-data selectors in this component read.
    const { container } = render(<WordReadinessStat {...props} active />);

    expect(container.querySelector('[data-active="true"]')).not.toBeNull();
  });

  it('is unmarked when another bucket is selected', () => {
    const { container } = render(
      <WordReadinessStat {...props} active={false} />,
    );

    expect(container.querySelector('[data-active="true"]')).toBeNull();
  });
});
