import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Mnemonics } from './Mnemonics';

afterEach(cleanup);

const heading = { text: 'Mnemonics' };

describe('Mnemonics', () => {
  it('lists each memory hook', () => {
    render(
      <Mnemonics
        heading={heading}
        mnemonics={[
          { id: 1, content: 'first hook' },
          { id: 2, content: 'second hook' },
        ]}
      />,
    );

    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual([
      'first hook',
      'second hook',
    ]);
  });

  it('says so when a word has none', () => {
    // Unlike the other optional modules this one keeps its card and explains
    // the gap, because the flip-card grid does not filter it out.
    render(<Mnemonics heading={heading} mnemonics={[]} />);

    expect(screen.getByText('No mnemonics available.')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('offers a close control when asked', () => {
    const onClose = vi.fn();

    render(
      <Mnemonics
        heading={heading}
        mnemonics={[{ id: 1, content: 'hook' }]}
        needClose
        onClose={onClose}
      />,
    );
    screen.getByRole('button', { name: 'Close' }).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
