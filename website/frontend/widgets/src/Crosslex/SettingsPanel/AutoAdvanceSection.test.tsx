import {
  AUTO_ADVANCE_MAX_SECONDS,
  CrosslexStorageProvider,
  createMemoryAdapter,
  type MemoryStorageAdapter,
} from '@whitelotus/front-features';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';

import { AutoAdvanceSection } from './AutoAdvanceSection';

afterEach(cleanup);

const renderSection = (
  initial: Partial<{
    autoAdvanceCorrectSeconds: number;
    autoAdvanceWrongSeconds: number;
  }> = {},
) => {
  const adapter: MemoryStorageAdapter = createMemoryAdapter(initial);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );

  render(<AutoAdvanceSection />, { wrapper });
  const [correct, wrong] = screen.getAllByRole('spinbutton');
  return { adapter, correct, wrong };
};

describe('the current values', () => {
  it('shows the stored seconds for each outcome', () => {
    const { correct, wrong } = renderSection({
      autoAdvanceCorrectSeconds: 3,
      autoAdvanceWrongSeconds: 7,
    });

    expect((correct as HTMLInputElement).value).toBe('3');
    expect((wrong as HTMLInputElement).value).toBe('7');
  });

  it('defaults to four seconds correct and eight wrong', () => {
    // Longer after a wrong answer: there is a correction to read.
    const { correct, wrong } = renderSection();

    expect((correct as HTMLInputElement).value).toBe('4');
    expect((wrong as HTMLInputElement).value).toBe('8');
  });

  it('bounds each input at the shared maximum', () => {
    const { correct, wrong } = renderSection();

    for (const input of [correct, wrong]) {
      expect(input.getAttribute('min')).toBe('0');
      expect(input.getAttribute('max')).toBe(String(AUTO_ADVANCE_MAX_SECONDS));
    }
  });
});

describe('changing a value', () => {
  it('writes the correct-answer delay', () => {
    const { adapter, correct } = renderSection();

    fireEvent.change(correct, { target: { value: '6' } });

    expect(adapter.read().autoAdvanceCorrectSeconds).toBe(6);
  });

  it('writes the wrong-answer delay independently', () => {
    // The two share a handler factory, so crossing the wires is the obvious
    // failure mode.
    const { adapter, wrong } = renderSection();

    fireEvent.change(wrong, { target: { value: '6' } });

    expect(adapter.read().autoAdvanceWrongSeconds).toBe(6);
    expect(adapter.read().autoAdvanceCorrectSeconds).toBe(4);
  });

  it('accepts zero, which turns auto-advance off', () => {
    // Zero is a real setting, not an empty value — it must not be coerced to
    // a default.
    const { adapter, correct } = renderSection();

    fireEvent.change(correct, { target: { value: '0' } });

    expect(adapter.read().autoAdvanceCorrectSeconds).toBe(0);
  });
});

describe('out-of-range input', () => {
  it('clamps anything above the maximum', () => {
    // The max attribute is advisory; a typed-in 999 still has to be caught.
    const { adapter, correct } = renderSection();

    fireEvent.change(correct, { target: { value: '999' } });

    expect(adapter.read().autoAdvanceCorrectSeconds).toBe(
      AUTO_ADVANCE_MAX_SECONDS,
    );
  });

  it('clamps a negative value up to zero', () => {
    const { adapter, correct } = renderSection();

    fireEvent.change(correct, { target: { value: '-5' } });

    expect(adapter.read().autoAdvanceCorrectSeconds).toBe(0);
  });

  it('treats a cleared field as zero rather than NaN', () => {
    // parseInt('') is NaN, which would render as an empty controlled input
    // and strand the field.
    const { adapter, correct } = renderSection();

    fireEvent.change(correct, { target: { value: '' } });

    expect(adapter.read().autoAdvanceCorrectSeconds).toBe(0);
  });
});
