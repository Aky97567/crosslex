import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BodyText } from './BodyText';
import { CtaText } from './CtaText';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See Card.test.tsx for the full explanation.
afterEach(cleanup);

describe('BodyText', () => {
  it('renders a paragraph by default', () => {
    render(<BodyText>Some prose</BodyText>);

    expect(screen.getByText('Some prose').tagName).toBe('P');
  });

  it('can render inline instead', () => {
    // Mnemonics puts body text inside <li>, where a nested <p> would be
    // invalid and would break the bullet layout.
    render(<BodyText as="span">Inline prose</BodyText>);

    expect(screen.getByText('Inline prose').tagName).toBe('SPAN');
  });

  it('appends a caller class without dropping its own', () => {
    render(<BodyText className="mb-20">Some prose</BodyText>);

    const el = screen.getByText('Some prose');
    expect(el.className).toContain('mb-20');
    expect(el.className).toContain('text-text');
  });

  it('scales up across the breakpoints', () => {
    // The responsive steps are the reason this primitive exists rather than
    //every consumer writing its own paragraph.
    render(<BodyText>Some prose</BodyText>);

    const el = screen.getByText('Some prose');
    expect(el.className).toContain('sm:text-md');
    expect(el.className).toContain('md:text-lg');
  });
});

describe('CtaText', () => {
  it('renders its content in the call-to-action colour', () => {
    render(<CtaText>Start →</CtaText>);

    const el = screen.getByText('Start →');
    expect(el.tagName).toBe('P');
    expect(el.className).toContain('text-text-cta');
  });

  it('appends a caller class without dropping its own', () => {
    render(<CtaText className="font-semibold">Start →</CtaText>);

    const el = screen.getByText('Start →');
    expect(el.className).toContain('font-semibold');
    expect(el.className).toContain('text-text-cta');
  });
});
