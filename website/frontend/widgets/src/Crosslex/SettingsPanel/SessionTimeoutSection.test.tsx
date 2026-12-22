import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readSessionTimeout,
  writeSessionTimeout,
} from '@whitelotus/front-features';

import { SessionTimeoutSection } from './SessionTimeoutSection';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const input = () => screen.getByRole('spinbutton') as HTMLInputElement;

describe('the current timeout', () => {
  it('shows the stored value', () => {
    writeSessionTimeout(25);

    render(<SessionTimeoutSection />);

    expect(input().value).toBe('25');
  });

  it('defaults to five minutes', () => {
    render(<SessionTimeoutSection />);

    expect(input().value).toBe('5');
  });

  it('explains what the number does', () => {
    render(<SessionTimeoutSection />);

    expect(screen.getByText('minutes of inactivity')).toBeDefined();
    expect(
      screen.getByText(/end automatically after this period/),
    ).toBeDefined();
  });
});

describe('changing it', () => {
  it('persists the new value', () => {
    render(<SessionTimeoutSection />);

    fireEvent.change(input(), { target: { value: '15' } });

    expect(readSessionTimeout()).toBe(15);
  });

  it('updates the field as well as storage', () => {
    // It is a controlled input over local state, so a write that skipped
    // setState would leave the field showing the old number.
    render(<SessionTimeoutSection />);

    fireEvent.change(input(), { target: { value: '15' } });

    expect(input().value).toBe('15');
  });
});

describe('invalid input', () => {
  it('floors a zero at one minute', () => {
    // Zero would end every session the instant it began.
    render(<SessionTimeoutSection />);

    fireEvent.change(input(), { target: { value: '0' } });

    expect(readSessionTimeout()).toBe(1);
    expect(input().value).toBe('1');
  });

  it('floors a negative value at one minute', () => {
    render(<SessionTimeoutSection />);

    fireEvent.change(input(), { target: { value: '-10' } });

    expect(readSessionTimeout()).toBe(1);
  });

  it('treats a cleared field as one minute rather than NaN', () => {
    render(<SessionTimeoutSection />);

    fireEvent.change(input(), { target: { value: '' } });

    expect(readSessionTimeout()).toBe(1);
    expect(input().value).toBe('1');
  });

  it('has no upper bound — a long session is a valid choice', () => {
    render(<SessionTimeoutSection />);

    fireEvent.change(input(), { target: { value: '600' } });

    expect(readSessionTimeout()).toBe(600);
  });
});
