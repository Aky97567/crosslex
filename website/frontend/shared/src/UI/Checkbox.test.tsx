import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChangeEvent } from 'react';

import { Checkbox } from './Checkbox';

afterEach(cleanup);

describe('Checkbox', () => {
  it('associates its label with the input', () => {
    // The whole row is a <label>, which is what makes the text itself
    // tappable — on mobile the box alone is a small target.
    render(<Checkbox checked={false} onChange={vi.fn()} label="Hardcore" />);

    expect(screen.getByLabelText('Hardcore')).toHaveProperty('checked', false);
  });

  it('reflects the checked state', () => {
    render(<Checkbox checked onChange={vi.fn()} label="Hardcore" />);

    expect(screen.getByLabelText('Hardcore')).toHaveProperty('checked', true);
  });

  it('reports a change with the new value', () => {
    // Read inside the handler: the input is controlled, so React reverts the
    // DOM node immediately afterwards and the stored event's live target
    // reads back as false.
    let seen: boolean | undefined;
    const onChange = vi.fn((e: ChangeEvent<HTMLInputElement>) => {
      seen = e.target.checked;
    });
    render(<Checkbox checked={false} onChange={onChange} label="Hardcore" />);

    fireEvent.click(screen.getByLabelText('Hardcore'));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(seen).toBe(true);
  });

  it('can be used without a label', () => {
    render(<Checkbox checked={false} onChange={vi.fn()} />);

    expect(screen.getByRole('checkbox')).toBeTruthy();
  });

  it('is tappable by its label text', () => {
    const onChange = vi.fn();
    render(<Checkbox checked={false} onChange={onChange} label="Hardcore" />);

    fireEvent.click(screen.getByText('Hardcore'));

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
