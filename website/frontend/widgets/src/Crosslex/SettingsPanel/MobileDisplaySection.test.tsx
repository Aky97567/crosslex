import {
  CrosslexStorageProvider,
  createMemoryAdapter,
  type MemoryStorageAdapter,
} from '@whitelotus/front-features';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';

import { MobileDisplaySection } from './MobileDisplaySection';

afterEach(cleanup);

const renderSection = (
  initial: Partial<{ mobileFullView: boolean; flipAnimation: boolean }> = {},
) => {
  const adapter: MemoryStorageAdapter = createMemoryAdapter(initial);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );

  render(<MobileDisplaySection />, { wrapper });
  const fullView = screen.getByLabelText('Show full word content');
  const flip = screen.getByLabelText('Flip card animation');
  return { adapter, fullView, flip };
};

describe('the two toggles', () => {
  it('are both off by default', () => {
    const { fullView, flip } = renderSection();

    expect((fullView as HTMLInputElement).checked).toBe(false);
    expect((flip as HTMLInputElement).checked).toBe(false);
  });

  it('reflect the stored values independently', () => {
    const { fullView, flip } = renderSection({
      mobileFullView: true,
      flipAnimation: false,
    });

    expect((fullView as HTMLInputElement).checked).toBe(true);
    expect((flip as HTMLInputElement).checked).toBe(false);
  });

  it('explain what each one changes', () => {
    renderSection();

    expect(
      screen.getByText(/See all sections instead of the summary card/),
    ).toBeDefined();
    expect(screen.getByText(/Off by default/)).toBeDefined();
  });
});

describe('full word content', () => {
  it('persists when switched on', () => {
    const { adapter, fullView } = renderSection();

    fireEvent.click(fullView);

    expect(adapter.read().mobileFullView).toBe(true);
  });

  it('persists when switched back off', () => {
    const { adapter, fullView } = renderSection({ mobileFullView: true });

    fireEvent.click(fullView);

    expect(adapter.read().mobileFullView).toBe(false);
  });
});

describe('the flip animation', () => {
  it('persists without touching the other toggle', () => {
    // Both read from the same context object, so writing the wrong key is the
    // failure worth guarding.
    const { adapter, flip } = renderSection();

    fireEvent.click(flip);

    expect(adapter.read().flipAnimation).toBe(true);
    expect(adapter.read().mobileFullView).toBe(false);
  });

  it('persists when switched back off', () => {
    const { adapter, flip } = renderSection({ flipAnimation: true });

    fireEvent.click(flip);

    expect(adapter.read().flipAnimation).toBe(false);
  });
});
