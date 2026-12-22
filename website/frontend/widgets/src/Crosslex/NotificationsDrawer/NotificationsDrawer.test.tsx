import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NotificationsDrawer } from './NotificationsDrawer';
import { CHANGELOG, CURRENT_BUILD_ID } from '../AlphaAnnouncement/changelog';

afterEach(cleanup);

const renderDrawer = (isOpen = true) => {
  const onClose = vi.fn();
  render(<NotificationsDrawer isOpen={isOpen} onClose={onClose} />);
  return { onClose };
};

const drawer = () =>
  screen.getByText('Release notes').closest('.fixed') as HTMLElement;

describe('the release list', () => {
  it('shows every changelog entry, not just the latest', () => {
    // This drawer is the only place a user can read past release notes; the
    // announcement card covers one build and then disappears.
    renderDrawer();

    for (const entry of Object.values(CHANGELOG)) {
      expect(screen.getByText(entry.returningUser.body)).toBeDefined();
    }
  });

  it('marks the current build as the latest', () => {
    renderDrawer();

    expect(screen.getAllByText('Latest')).toHaveLength(1);
  });

  it('lists the individual changes of a build that has them', () => {
    const withChanges = Object.values(CHANGELOG).find(
      e => e.returningUser.changes.length > 0,
    )!;

    renderDrawer();

    for (const change of withChanges.returningUser.changes) {
      expect(screen.getByText(change)).toBeDefined();
    }
  });
});

describe('the build dates', () => {
  it('renders a build id as a readable date', () => {
    // Build ids are shaped alpha-YYYY-MM-DD-slug; showing the raw id would
    // put a slug in front of the user.
    renderDrawer();

    expect(screen.queryByText(CURRENT_BUILD_ID)).toBeNull();
    expect(screen.getAllByText(/\d{1,2} \w+ \d{4}/).length).toBeGreaterThan(0);
  });

  it('formats the date in day-month-year order', () => {
    // Explicitly en-GB in the component, so this does not drift with the
    // test machine's locale.
    const dated = Object.keys(CHANGELOG).find(id =>
      /alpha-\d{4}-\d{2}-\d{2}/.test(id),
    )!;
    const [, iso] = dated.match(/alpha-(\d{4}-\d{2}-\d{2})/)!;
    const [year, month, day] = iso.split('-').map(Number);
    const expected = new Date(year, month - 1, day).toLocaleDateString(
      'en-GB',
      { day: 'numeric', month: 'long', year: 'numeric' },
    );

    renderDrawer();

    expect(screen.getAllByText(expected).length).toBeGreaterThan(0);
  });
});

describe('open and closed', () => {
  it('slides in when open', () => {
    renderDrawer(true);

    expect(drawer().className).toContain('translate-x-0');
  });

  it('slides off-screen when closed', () => {
    renderDrawer(false);

    expect(drawer().className).toContain('translate-x-full');
  });

  it('shows a backdrop only while open', () => {
    renderDrawer(true);
    expect(document.querySelector('.bg-dark')).not.toBeNull();
    cleanup();

    renderDrawer(false);

    expect(document.querySelector('.bg-dark')).toBeNull();
  });
});

describe('closing', () => {
  it('reports a click on the close button', () => {
    const { onClose } = renderDrawer();

    fireEvent.click(
      screen.getByRole('button', { name: 'Close notifications' }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reports a click on the backdrop', () => {
    const { onClose } = renderDrawer();

    fireEvent.click(document.querySelector('.bg-dark')!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
