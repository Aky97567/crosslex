import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SteppedSlider } from './SteppedSlider';

// globals: false in this repo, so Testing Library's auto-cleanup never
// registers. See Card.test.tsx for the full explanation.
afterEach(cleanup);

const options = [
  { value: 'slow', label: 'Slow' },
  { value: 'normal', label: 'Normal' },
  { value: 'fast', label: 'Fast' },
];

const renderSlider = (value = 'normal', ariaLabel?: string) => {
  const onChange = vi.fn();
  render(
    <SteppedSlider
      options={options}
      value={value}
      onChange={onChange}
      ariaLabel={ariaLabel}
    />,
  );
  return { onChange };
};

describe('SteppedSlider', () => {
  it('offers one marker per option', () => {
    renderSlider();

    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('names the group for assistive tech', () => {
    renderSlider('normal', 'Playback speed');

    expect(screen.getByRole('group', { name: 'Playback speed' })).toBeTruthy();
  });

  it('marks the selected option as pressed', () => {
    // aria-pressed rather than a radio group: the markers are buttons, so
    // this is what tells a screen reader which one is active.
    renderSlider('normal');

    expect(
      screen
        .getByRole('button', { name: 'Normal' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('marks the others as not pressed', () => {
    renderSlider('normal');

    expect(
      screen.getByRole('button', { name: 'Slow' }).getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('reports the value of the marker that was tapped', () => {
    const { onChange } = renderSlider('normal');

    fireEvent.click(screen.getByRole('button', { name: 'Fast' }));

    expect(onChange).toHaveBeenCalledWith('fast');
  });

  it('reports a tap on the already-selected marker too', () => {
    // The caller decides whether that is a no-op; the control does not
    // swallow it.
    const { onChange } = renderSlider('normal');

    fireEvent.click(screen.getByRole('button', { name: 'Normal' }));

    expect(onChange).toHaveBeenCalledWith('normal');
  });

  it('insets the track so it starts and ends under the outer markers', () => {
    // Half a step in from each end — otherwise the track overshoots the first
    // and last dots.
    const { container } = render(
      <SteppedSlider options={options} value="normal" onChange={vi.fn()} />,
    );

    const track = container.querySelector('[style*="left"]') as HTMLElement;
    expect(track.style.left).toBe(`${(50 / 3).toString()}%`);
    expect(track.style.right).toBe(`${(50 / 3).toString()}%`);
  });

  it('works with numeric option values', () => {
    const onChange = vi.fn();
    render(
      <SteppedSlider
        options={[
          { value: 1, label: 'One' },
          { value: 2, label: 'Two' },
        ]}
        value={1}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Two' }));

    expect(onChange).toHaveBeenCalledWith(2);
  });
});
