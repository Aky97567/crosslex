import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readHardcoreMode,
  writeHardcoreMode,
} from '@whitelotus/front-features';

import { HardcoreModeSection } from './HardcoreModeSection';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const checkbox = () => screen.getByRole('checkbox') as HTMLInputElement;

describe('the current setting', () => {
  it('is off by default', () => {
    render(<HardcoreModeSection />);

    expect(checkbox().checked).toBe(false);
  });

  it('reflects the stored value', () => {
    writeHardcoreMode(true);

    render(<HardcoreModeSection />);

    expect(checkbox().checked).toBe(true);
  });

  it('says what it does to exercises', () => {
    // The name alone does not tell the learner they are giving up the Peek
    // hint, so the explanation is part of the control.
    render(<HardcoreModeSection />);

    expect(screen.getByText('Hardcore word completion')).toBeDefined();
    expect(screen.getByText(/Disables the Peek hint/)).toBeDefined();
  });
});

describe('toggling it', () => {
  it('turns it on and persists that', () => {
    render(<HardcoreModeSection />);

    fireEvent.click(checkbox());

    expect(checkbox().checked).toBe(true);
    expect(readHardcoreMode()).toBe(true);
  });

  it('turns it back off again', () => {
    // The storage helper writes 'true' and removes the key otherwise, so the
    // off path is a different code path, not a symmetric write.
    writeHardcoreMode(true);
    render(<HardcoreModeSection />);

    fireEvent.click(checkbox());

    expect(checkbox().checked).toBe(false);
    expect(readHardcoreMode()).toBe(false);
  });
});
