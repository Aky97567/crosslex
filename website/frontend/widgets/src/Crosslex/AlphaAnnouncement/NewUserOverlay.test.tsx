import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readActiveLevel, readLevelSelected } from '@whitelotus/front-features';

import { NewUserOverlay } from './NewUserOverlay';
import type { ChangelogEntry } from './changelog';

afterEach(cleanup);
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const entry: ChangelogEntry = {
  newUser: {
    heading: 'Welcome to the alpha',
    body: 'Here is what this is.',
    cta: "Let's go →",
  },
  returningUser: { heading: 'Back', body: 'Body', changes: [] },
};

const renderOverlay = () => {
  const onDismiss = vi.fn();
  render(
    <NewUserOverlay
      entry={entry}
      buildId="alpha-test-build"
      onDismiss={onDismiss}
    />,
  );
  return { onDismiss };
};

const levelCard = (label: string) =>
  screen.getByText(label).closest('button, [role="button"]') ??
  screen.getByText(label).parentElement!;

const next = () => screen.getByRole('button', { name: 'Next →' });

describe('step one: choosing a level', () => {
  it('asks for the level before anything else', () => {
    // The word pool is level-scoped, so the app cannot start a session until
    // this is answered.
    renderOverlay();

    expect(screen.getByText("What's your German level?")).toBeDefined();
    expect(screen.queryByText('Welcome to the alpha')).toBeNull();
  });

  it('offers all four levels with their descriptions', () => {
    renderOverlay();

    for (const label of ['A1', 'A2', 'B1', 'B2']) {
      expect(screen.getByText(label)).toBeDefined();
    }
    expect(screen.getByText('Getting started')).toBeDefined();
    expect(screen.getByText('Advanced fluency')).toBeDefined();
  });

  it('keeps Next disabled until a level is picked', () => {
    // There is no default: picking for the learner would silently set a pool
    // that may not match them.
    renderOverlay();

    expect(next()).toHaveProperty('disabled', true);
  });

  it('enables Next once a level is picked', () => {
    renderOverlay();

    fireEvent.click(levelCard('A2'));

    expect(next()).toHaveProperty('disabled', false);
  });

  it('lets the choice be changed before continuing', () => {
    renderOverlay();

    fireEvent.click(levelCard('A2'));
    fireEvent.click(levelCard('B2'));
    fireEvent.click(next());

    expect(readActiveLevel()).toBe('b2');
  });

  it('accepts B1 as a deliberate choice, not just the default', () => {
    // b1 is what readActiveLevel returns with nothing stored, so picking it
    // explicitly writes the same level — but it must still mark the level as
    // chosen, or a learner who answered looks identical to one who never did.
    renderOverlay();

    fireEvent.click(levelCard('B1'));
    fireEvent.click(next());
    fireEvent.click(screen.getByRole('button', { name: "Let's go →" }));

    expect(readActiveLevel()).toBe('b1');
    expect(readLevelSelected()).toBe(true);
  });

  it('writes nothing until Next is pressed', () => {
    renderOverlay();

    fireEvent.click(levelCard('A1'));

    expect(readActiveLevel()).toBe('b1');
  });
});

describe('moving to step two', () => {
  it('stores the chosen level', () => {
    renderOverlay();
    fireEvent.click(levelCard('A1'));

    fireEvent.click(next());

    expect(readActiveLevel()).toBe('a1');
  });

  it("shows the build's welcome copy", () => {
    renderOverlay();
    fireEvent.click(levelCard('A1'));

    fireEvent.click(next());

    expect(screen.getByText('Welcome to the alpha')).toBeDefined();
    expect(screen.getByText('Here is what this is.')).toBeDefined();
    expect(screen.getByRole('button', { name: "Let's go →" })).toBeDefined();
  });

  it('leaves the level picker behind', () => {
    renderOverlay();
    fireEvent.click(levelCard('A1'));

    fireEvent.click(next());

    expect(screen.queryByText("What's your German level?")).toBeNull();
  });
});

describe('the final call to action', () => {
  const toStepTwo = () => {
    const harness = renderOverlay();
    fireEvent.click(levelCard('A1'));
    fireEvent.click(next());
    return harness;
  };

  it('records that the level was chosen deliberately', () => {
    // Distinct from the level itself: this flag is what tells the app the
    // learner was asked rather than defaulted.
    toStepTwo();

    fireEvent.click(screen.getByRole('button', { name: "Let's go →" }));

    expect(readLevelSelected()).toBe(true);
  });

  it('records the build as seen', () => {
    toStepTwo();

    fireEvent.click(screen.getByRole('button', { name: "Let's go →" }));

    expect(localStorage.getItem('crosslex:seen_build')).toBe(
      'alpha-test-build',
    );
  });

  it('hands control back to the app', () => {
    const { onDismiss } = toStepTwo();

    fireEvent.click(screen.getByRole('button', { name: "Let's go →" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('still releases the app when the write fails', () => {
    // The overlay blocks the whole app, so a storage failure must not trap
    // the learner behind it.
    const { onDismiss } = toStepTwo();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    fireEvent.click(screen.getByRole('button', { name: "Let's go →" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
