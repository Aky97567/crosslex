import {
  CrosslexStorageProvider,
  createMemoryAdapter,
} from '@whitelotus/front-features';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { SettingsPanel } from './SettingsPanel';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const renderPanel = (isOpen: boolean, onClose = vi.fn()) => {
  const adapter = createMemoryAdapter();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CrosslexStorageProvider adapter={adapter}>
      {children}
    </CrosslexStorageProvider>
  );

  const view = render(<SettingsPanel isOpen={isOpen} onClose={onClose} />, {
    wrapper,
  });
  return { ...view, onClose };
};

const drawer = () =>
  screen.getByText('Settings').closest('.fixed') as HTMLElement;

describe('every section is mounted', () => {
  it('composes the full settings list', () => {
    // The panel is composition only; this is the guard against a section
    // being added to the directory but never wired in.
    renderPanel(true);

    // By role, not by text: the Storage usage section lists one row per
    // stored key and several of those row labels match a section heading
    // ('Session timeout', 'Known words'), so a text query finds two nodes.
    for (const heading of [
      'German level',
      'Session timeout',
      'Auto-advance',
      'Mobile display',
      'Exercises',
      'Storage usage',
      'Known words',
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeDefined();
    }
  });

  it('links to the privacy notice', () => {
    // The page is a static file outside the SPA and nothing else links to it,
    // so this anchor is the only way a user reaches the disclosure.
    renderPanel(true);

    const link = screen.getByRole('link', { name: 'Privacy notice' });

    expect(link.getAttribute('href')).toBe('/privacy.html');
  });

  it('links to the Impressum', () => {
    // Same reasoning, and it is a legal requirement under DDG §5 that it be
    // reachable — an Impressum nobody can find does not discharge the duty.
    renderPanel(true);

    const link = screen.getByRole('link', { name: 'Impressum' });

    expect(link.getAttribute('href')).toBe('/impressum.html');
  });
});

describe('open and closed', () => {
  it('slides the drawer in when open', () => {
    renderPanel(true);

    expect(drawer().className).toContain('translate-x-0');
  });

  it('slides it off-screen when closed, rather than unmounting it', () => {
    // It stays mounted so the transition can play; that also means its
    // sections keep their state between openings.
    renderPanel(false);

    expect(drawer().className).toContain('translate-x-full');
    expect(screen.getByRole('heading', { name: 'German level' })).toBeDefined();
  });

  it('shows a backdrop only while open', () => {
    const { unmount } = renderPanel(true);
    expect(document.querySelector('.bg-dark')).not.toBeNull();
    unmount();

    renderPanel(false);

    expect(document.querySelector('.bg-dark')).toBeNull();
  });
});

describe('closing', () => {
  it('reports a click on the close button', () => {
    const { onClose } = renderPanel(true);

    fireEvent.click(screen.getByRole('button', { name: 'Close settings' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reports a click on the backdrop', () => {
    // Tapping outside a drawer is the expected way to dismiss it on mobile.
    const { onClose } = renderPanel(true);

    fireEvent.click(document.querySelector('.bg-dark')!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('gives the close button an accessible name', () => {
    // Its label is a bare ✕ glyph, which reads as nothing useful.
    renderPanel(true);

    expect(
      screen.getByRole('button', { name: 'Close settings' }),
    ).toBeDefined();
  });
});
