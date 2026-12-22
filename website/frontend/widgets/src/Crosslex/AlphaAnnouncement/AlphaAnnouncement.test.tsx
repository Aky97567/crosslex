import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AlphaAnnouncement } from './AlphaAnnouncement';
import { CHANGELOG, CURRENT_BUILD_ID } from './changelog';

afterEach(cleanup);
beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

const SEEN_BUILD = 'crosslex:seen_build';
const entry = CHANGELOG[CURRENT_BUILD_ID];

const renderAnnouncement = () => {
  const onAllDismissed = vi.fn();
  const view = render(<AlphaAnnouncement onAllDismissed={onAllDismissed} />);
  return { ...view, onAllDismissed };
};

describe('the changelog itself', () => {
  it('has an entry for the current build', () => {
    // Without one the widget renders nothing at all, so a build cut without
    // a changelog entry silently stops announcing anything. This is the
    // guard for the release rule in docs/alpha-announcement.md.
    expect(entry).toBeDefined();
    expect(entry.newUser.heading.length).toBeGreaterThan(0);
    expect(entry.returningUser.heading.length).toBeGreaterThan(0);
  });
});

describe('a first-time visitor', () => {
  it('gets the blocking overlay, starting at the level picker', () => {
    renderAnnouncement();

    expect(screen.getByText("What's your German level?")).toBeDefined();
  });

  it('is treated as new when storage cannot be read at all', () => {
    // getItem throwing is indistinguishable from "never seen", and showing
    // the onboarding again beats showing nothing.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    renderAnnouncement();

    expect(screen.getByText("What's your German level?")).toBeDefined();
  });
});

describe('a returning visitor on an older build', () => {
  it('gets the dismissible card, not the overlay', () => {
    localStorage.setItem(SEEN_BUILD, 'alpha-some-older-build');

    renderAnnouncement();

    expect(screen.getByText(entry.returningUser.heading)).toBeDefined();
    expect(screen.queryByText("What's your German level?")).toBeNull();
  });
});

describe('a returning visitor on the current build', () => {
  it('sees nothing', () => {
    localStorage.setItem(SEEN_BUILD, CURRENT_BUILD_ID);

    const { container } = renderAnnouncement();

    expect(container.firstChild).toBeNull();
  });
});

describe('dismissal', () => {
  it('unmounts the card and notifies the app', () => {
    // The app uses this signal to start its coach marks, which must not
    // compete with the announcement for attention.
    localStorage.setItem(SEEN_BUILD, 'alpha-some-older-build');
    const { container, onAllDismissed } = renderAnnouncement();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(container.firstChild).toBeNull();
    expect(onAllDismissed).toHaveBeenCalledTimes(1);
  });

  it('stays dismissed for the rest of the session', () => {
    localStorage.setItem(SEEN_BUILD, 'alpha-some-older-build');
    const { container, rerender } = renderAnnouncement();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    rerender(<AlphaAnnouncement />);

    expect(container.firstChild).toBeNull();
  });

  it('works without an onAllDismissed handler', () => {
    // The prop is optional; the optional call is what stops a crash here.
    localStorage.setItem(SEEN_BUILD, 'alpha-some-older-build');
    const { container } = render(<AlphaAnnouncement />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(container.firstChild).toBeNull();
  });
});

describe('a build with no changelog entry', () => {
  it('renders nothing rather than crashing', async () => {
    // CHANGELOG[CURRENT_BUILD_ID] is a plain lookup, so a build id without a
    // matching entry yields undefined and every field access would throw.
    vi.resetModules();
    vi.doMock('./changelog', () => ({
      CURRENT_BUILD_ID: 'alpha-build-with-no-entry',
      CHANGELOG: {},
    }));
    const { AlphaAnnouncement: Unannounced } =
      await import('./AlphaAnnouncement');

    const { container } = render(<Unannounced />);

    expect(container.firstChild).toBeNull();
    vi.doUnmock('./changelog');
  });
});
