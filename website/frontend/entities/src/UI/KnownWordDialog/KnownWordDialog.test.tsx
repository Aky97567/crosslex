import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { KnownWordDialog } from './KnownWordDialog';

afterEach(cleanup);

const setup = () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(<KnownWordDialog onConfirm={onConfirm} onCancel={onCancel} />);
  return { onConfirm, onCancel };
};

const confirm = () => screen.getByRole('button', { name: 'Already know it →' });

describe('KnownWordDialog', () => {
  it('explains what marking a word as known does', () => {
    // It removes the word from future sessions, which is not obvious from the
    // button alone and is why the dialog exists at all.
    setup();

    expect(screen.getByText('Mark as known?')).toBeTruthy();
    expect(screen.getByText(/removed from your future sessions/)).toBeTruthy();
  });

  it('says the decision can be undone from Settings', () => {
    setup();

    expect(screen.getByText(/restore it any time from Settings/)).toBeTruthy();
  });

  it('confirms without suppressing the prompt by default', () => {
    const { onConfirm } = setup();

    fireEvent.click(confirm());

    expect(onConfirm).toHaveBeenCalledWith(false);
  });

  it('passes the suppression choice through when ticked', () => {
    // The caller is what persists the flag; the dialog only reports it.
    const { onConfirm } = setup();

    fireEvent.click(screen.getByLabelText("Don't show this again"));
    fireEvent.click(confirm());

    expect(onConfirm).toHaveBeenCalledWith(true);
  });

  it('lets the box be unticked again before confirming', () => {
    const { onConfirm } = setup();
    const box = screen.getByLabelText("Don't show this again");

    fireEvent.click(box);
    fireEvent.click(box);
    fireEvent.click(confirm());

    expect(onConfirm).toHaveBeenCalledWith(false);
  });

  it('cancels from the Cancel button', () => {
    const { onCancel, onConfirm } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('cancels from a tap outside the dialog', () => {
    // Tapping the backdrop is how a dialog is dismissed on mobile.
    const { onCancel } = setup();

    fireEvent.click(document.querySelector('.bg-dark')!);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
