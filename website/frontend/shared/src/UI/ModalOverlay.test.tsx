import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ModalOverlay } from './ModalOverlay';

afterEach(cleanup);

describe('ModalOverlay', () => {
  it('renders what it is given', () => {
    render(
      <ModalOverlay>
        <p>content</p>
      </ModalOverlay>,
    );

    expect(screen.getByText('content')).toBeTruthy();
  });

  it('covers the viewport', () => {
    // It backs the onboarding overlay and the known-word dialog, both of
    // which must block the app underneath rather than scroll with it.
    const { container } = render(
      <ModalOverlay>
        <p>content</p>
      </ModalOverlay>,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('fixed');
    expect(root.className).toContain('inset-0');
  });

  it('caps and centres its content', () => {
    const { container } = render(
      <ModalOverlay>
        <p>content</p>
      </ModalOverlay>,
    );

    const inner = container.querySelector('.max-w-400');
    expect(inner).not.toBeNull();
  });
});
