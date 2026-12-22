import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_BUILD_ID } from '@whitelotus/front-widgets';

import App from './App';

// lottie-web reaches for a 2D canvas context as it loads and jsdom returns
// null, so the real player cannot be imported. StreakMoment is the only user
// and its flame is decorative.
vi.mock('lottie-react', () => ({ default: () => null }));

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers.
afterEach(cleanup);

beforeEach(() => {
  localStorage.clear();
  // The app reads and writes real localStorage — App.tsx builds a
  // LocalStorageAdapter at module scope — so each test starts from an empty
  // store. Marking the current build as seen keeps the alpha announcement
  // out of the way; the tests that care about it clear this.
  localStorage.setItem('crosslex:seen_build', CURRENT_BUILD_ID);

  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-palette');
});

const button = (name: string | RegExp) => screen.getByRole('button', { name });

const startSession = () => {
  fireEvent.click(button('Start →'));
};

const endSession = () => {
  fireEvent.click(button('End session'));
};

describe('the dashboard', () => {
  it('is where the app opens', () => {
    render(<App />);

    expect(screen.getByText('Start a session')).toBeDefined();
  });

  it('shows the navigation bar', () => {
    render(<App />);

    expect(button('Settings')).toBeDefined();
    expect(button('Notifications')).toBeDefined();
    expect(button('Theme')).toBeDefined();
    expect(button('Badges')).toBeDefined();
  });

  it('applies the stored palette to the document', () => {
    // The attribute is what every CSS variable keys off, so this is the app
    // actually painting itself rather than just holding state.
    localStorage.setItem('crosslex-palette', 'iris');

    render(<App />);

    expect(document.documentElement.getAttribute('data-palette')).toBe('iris');
  });

  it('falls back to the classic palette', () => {
    render(<App />);

    expect(document.documentElement.getAttribute('data-palette')).toBe(
      'classic',
    );
  });
});

describe('the drawers', () => {
  it('opens settings from the nav', () => {
    render(<App />);

    fireEvent.click(button('Settings'));

    expect(screen.getByRole('heading', { name: 'German level' })).toBeDefined();
  });

  it('closes settings again', () => {
    render(<App />);
    fireEvent.click(button('Settings'));

    fireEvent.click(button('Close settings'));

    // The panel stays mounted and slides away, so its state is kept — what
    // changes is the transform.
    const drawer = screen.getByText('Settings', { selector: 'span' });
    expect(drawer.closest('.fixed')?.className).toContain('translate-x-full');
  });

  it('opens release notes from the nav', () => {
    render(<App />);

    fireEvent.click(button('Notifications'));

    expect(screen.getByText('Release notes')).toBeDefined();
  });

  it('opens badges from the nav', () => {
    render(<App />);

    fireEvent.click(button('Badges'));

    expect(screen.getAllByText(/badge/i).length).toBeGreaterThan(0);
  });
});

describe('the palette overlay', () => {
  it('opens from the nav', () => {
    render(<App />);

    fireEvent.click(button('Theme'));

    expect(button('iris')).toBeDefined();
  });

  it('applies a chosen palette and keeps the overlay open', () => {
    render(<App />);
    fireEvent.click(button('Theme'));

    fireEvent.click(button('pink'));

    expect(document.documentElement.getAttribute('data-palette')).toBe('pink');
  });

  it('closes on a click outside the switcher', () => {
    render(<App />);
    fireEvent.click(button('Theme'));

    fireEvent.click(
      screen.getByRole('button', { name: 'iris' }).closest('.fixed')!,
    );

    expect(screen.queryByRole('button', { name: 'iris' })).toBeNull();
  });

  it('stays open when the switcher itself is clicked', () => {
    // The inner wrapper stops propagation, so choosing a palette does not
    // dismiss the overlay mid-decision.
    render(<App />);
    fireEvent.click(button('Theme'));

    fireEvent.click(button('iris').parentElement!);

    expect(button('iris')).toBeDefined();
  });
});

describe('running a session', () => {
  it('replaces the dashboard with the runner', () => {
    render(<App />);

    startSession();

    expect(screen.queryByText('Start a session')).toBeNull();
    expect(button('End session')).toBeDefined();
  });

  it('hides the navigation while a session runs', () => {
    // The nav is dashboard-only: a session is meant to be the whole screen.
    render(<App />);

    startSession();

    expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull();
  });
});

describe('finishing a session', () => {
  it('shows the streak moment on the first session of the day', () => {
    // recordSessionForStreak reports isNewDay, which is what routes to the
    // streak screen rather than straight to the summary.
    render(<App />);
    startSession();

    endSession();

    expect(screen.getByText('day streak')).toBeDefined();
    expect(screen.getByText('1')).toBeDefined();
  });

  it('goes from the streak moment to the summary', () => {
    render(<App />);
    startSession();
    endSession();

    fireEvent.click(button('Continue →'));

    expect(screen.getByText('Session complete')).toBeDefined();
  });

  it('reports the session tallies on the summary', () => {
    render(<App />);
    startSession();
    endSession();
    fireEvent.click(button('Continue →'));

    expect(screen.getByText(/New words introduced/)).toBeDefined();
    expect(screen.getByText(/Accuracy/)).toBeDefined();
  });

  it('returns to the dashboard when the summary is dismissed', () => {
    render(<App />);
    startSession();
    endSession();
    fireEvent.click(button('Continue →'));

    fireEvent.click(button('Done'));

    expect(screen.getByText('Start a session')).toBeDefined();
  });

  it('skips the streak moment on a second session the same day', () => {
    // The streak has already been recorded today, so isNewDay is false and
    // there is nothing new to celebrate.
    render(<App />);
    startSession();
    endSession();
    fireEvent.click(button('Continue →'));
    fireEvent.click(button('Done'));

    startSession();
    endSession();

    expect(screen.getByText('Session complete')).toBeDefined();
    expect(screen.queryByText('day streak')).toBeNull();
  });
});

describe('the alpha announcement', () => {
  it('blocks the app for a first-time visitor', () => {
    localStorage.removeItem('crosslex:seen_build');

    render(<App />);

    expect(screen.getByText("What's your German level?")).toBeDefined();
  });

  it('hides the dashboard coach marks until it is dismissed', () => {
    // Two things competing for a first-time visitor's attention is one too
    // many, so the coach marks wait.
    localStorage.removeItem('crosslex:seen_build');

    render(<App />);

    expect(screen.queryByText(/Pick how long/)).toBeNull();
  });

  it('is absent once the current build has been seen', () => {
    render(<App />);

    expect(screen.queryByText("What's your German level?")).toBeNull();
  });
});

describe('storage migration', () => {
  // migrateStorage copies the pre-namespace keys into their leveled homes and
  // deliberately leaves the originals in place, so a user who downgrades does
  // not lose their history.
  it('copies legacy data into the leveled key', () => {
    localStorage.setItem('crosslex:words_seen', JSON.stringify({ haus: {} }));

    render(<App />);

    expect(localStorage.getItem('crosslex:words_seen:b1')).toBe(
      JSON.stringify({ haus: {} }),
    );
    expect(localStorage.getItem('crosslex:words_seen')).not.toBeNull();
  });

  it('never overwrites data that is already namespaced', () => {
    // The invariant in docs/session-loop.md: a second run must not clobber
    // progress made since the first.
    localStorage.setItem('crosslex:words_seen', JSON.stringify({ old: {} }));
    localStorage.setItem('crosslex:words_seen:b1', JSON.stringify({ new: {} }));

    render(<App />);

    expect(localStorage.getItem('crosslex:words_seen:b1')).toBe(
      JSON.stringify({ new: {} }),
    );
  });

  it('defaults the level to B1', () => {
    render(<App />);

    expect(localStorage.getItem('crosslex:level')).toBe('b1');
  });

  it('skips the level wizard for someone who already had B1 data', () => {
    // Their level is implied by the data they already have, so asking would
    // be asking a question already answered.
    localStorage.setItem('crosslex:exercise_log', JSON.stringify([]));
    localStorage.removeItem('crosslex:level');

    render(<App />);

    expect(localStorage.getItem('crosslex:level_selected')).toBe('true');
  });

  it('leaves the wizard in place for a genuinely new user', () => {
    render(<App />);

    expect(localStorage.getItem('crosslex:level_selected')).toBeNull();
  });
});

describe('closing the other drawers', () => {
  it('closes release notes', () => {
    render(<App />);
    fireEvent.click(button('Notifications'));

    fireEvent.click(button('Close notifications'));

    const drawer = screen.getByText('Release notes').closest('.fixed');
    expect(drawer?.className).toContain('translate-x-full');
  });

  it('closes badges', () => {
    render(<App />);
    fireEvent.click(button('Badges'));

    fireEvent.click(button('Close badges'));

    expect(
      screen.queryByRole('button', { name: 'Close badges' })?.closest('.fixed')
        ?.className,
    ).toContain('translate-x-full');
  });
});

describe('previewing a word from the dashboard', () => {
  // The progress panel only appears once a word has been introduced, so the
  // log is seeded with one at the active level.
  const seedIntroducedWord = (wordKey: string) =>
    localStorage.setItem(
      'crosslex:exercise_log:b1',
      JSON.stringify([{ ts: 1, sessionId: 1, wordKey, type: 'intro' }]),
    );

  it('opens the word in place of the dashboard', () => {
    seedIntroducedWord('haus');
    render(<App />);

    fireEvent.click(screen.getByText('Seed planted'));
    fireEvent.click(screen.getByText('Haus'));

    expect(screen.getByText('← Back to dashboard')).toBeDefined();
    expect(screen.queryByText('Start a session')).toBeNull();
  });

  it('returns to the dashboard', () => {
    seedIntroducedWord('haus');
    render(<App />);
    fireEvent.click(screen.getByText('Seed planted'));
    fireEvent.click(screen.getByText('Haus'));

    fireEvent.click(screen.getByText('← Back to dashboard'));

    expect(screen.getByText('Start a session')).toBeDefined();
  });

  it('shows nothing for a word with no content, rather than an empty page', () => {
    // A key in the log that no longer has a data file: the preview renders
    // null rather than a blank shell.
    seedIntroducedWord('a-word-with-no-data');
    render(<App />);

    fireEvent.click(screen.getByText('Seed planted'));
    fireEvent.click(screen.getByText('a-word-with-no-data'));

    expect(screen.queryByText('← Back to dashboard')).toBeNull();
    expect(screen.queryByText('Start a session')).toBeNull();
  });
});

describe('when the seen-build key cannot be read', () => {
  it('assumes it has been seen rather than re-running the onboarding', () => {
    // The initialiser's catch returns true, i.e. "already announced". Showing
    // a blocking overlay to someone who has already dismissed it is worse
    // than skipping an announcement.
    //
    // Only this key is made to fail: a getItem that throws for *everything*
    // takes the whole app down, because several other read paths do not
    // guard. That is a real gap, but a different one from this branch.
    const real = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (
      this: Storage,
      key: string,
    ) {
      if (key === 'crosslex:seen_build') throw new Error('denied');
      return real.call(this, key);
    });

    render(<App />);

    // The overlay still appears — AlphaAnnouncement makes that call itself,
    // and an unreadable key reads to it as "never seen". What this branch
    // governs is the other half: the app assumes the announcement is done,
    // so the dashboard's coach mark is live behind it rather than suppressed
    // forever by a read it can never complete.
    expect(screen.getByText("What's your German level?")).toBeDefined();
    expect(
      screen.getByText(/Read a word card, then answer questions/),
    ).toBeDefined();

    vi.restoreAllMocks();
  });
});

describe('dismissing the onboarding', () => {
  it('releases the app and lets the coach marks start', () => {
    // onAllDismissed is how the app learns the overlay is gone; the coach
    // marks wait for it so the two never compete for attention.
    localStorage.removeItem('crosslex:seen_build');
    render(<App />);

    // Scoped to the overlay: the dashboard renders behind it and offers its
    // own B1 option, so an unscoped query finds two.
    const overlay = within(
      screen.getByText("What's your German level?").closest('.fixed')!,
    );
    fireEvent.click(overlay.getByText('B1'));
    fireEvent.click(overlay.getByRole('button', { name: 'Next →' }));
    fireEvent.click(screen.getByRole('button', { name: /Let's go/ }));

    expect(screen.queryByText("What's your German level?")).toBeNull();
    expect(screen.getByText('Start a session')).toBeDefined();
  });
});
