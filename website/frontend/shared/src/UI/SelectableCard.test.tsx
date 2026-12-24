import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SelectableCard } from './SelectableCard';

afterEach(cleanup);

describe('SelectableCard', () => {
  it('is a button, so it is reachable by keyboard', () => {
    render(
      <SelectableCard active={false} onClick={vi.fn()}>
        B1
      </SelectableCard>,
    );

    expect(screen.getByRole('button', { name: 'B1' })).toBeTruthy();
  });

  it('reports a tap', () => {
    const onClick = vi.fn();
    render(
      <SelectableCard active={false} onClick={onClick}>
        B1
      </SelectableCard>,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('publishes its selected state as a data attribute', () => {
    // Consumers style their own children off this with group-data selectors —
    // WordReadinessStat is the one that relies on it.
    render(
      <SelectableCard active onClick={vi.fn()}>
        B1
      </SelectableCard>,
    );

    expect(screen.getByRole('button').dataset.active).toBe('true');
  });

  it('publishes false when not selected', () => {
    render(
      <SelectableCard active={false} onClick={vi.fn()}>
        B1
      </SelectableCard>,
    );

    expect(screen.getByRole('button').dataset.active).toBe('false');
  });

  it('shows a border by default', () => {
    render(
      <SelectableCard active={false} onClick={vi.fn()}>
        B1
      </SelectableCard>,
    );

    expect(screen.getByRole('button').className).toContain('border-brand');
  });

  it('can drop its border for use inside a grid of stats', () => {
    // The border is kept in the box model so the layout does not shift on
    // selection; only its colour goes transparent.
    render(
      <SelectableCard active={false} onClick={vi.fn()} bordered={false}>
        B1
      </SelectableCard>,
    );

    const el = screen.getByRole('button');
    expect(el.className).toContain('border-transparent');
    expect(el.className).toContain('border-2');
  });

  it('keeps the selected styling even when unbordered', () => {
    render(
      <SelectableCard active onClick={vi.fn()} bordered={false}>
        B1
      </SelectableCard>,
    );

    expect(screen.getByRole('button').className).toContain('bg-brand-2');
  });
});
