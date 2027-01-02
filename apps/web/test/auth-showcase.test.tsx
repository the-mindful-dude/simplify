// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthShowcase } from '../components/auth-showcase';

describe('authentication product showcase', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('renders the discovery demonstration and advances through product-specific slides', () => {
    render(<AuthShowcase />);

    expect(screen.getByRole('heading', { name: /find the building block/i })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(
      screen.getByRole('heading', { name: /bring independent capabilities together/i }),
    ).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(
      screen.getByRole('heading', { name: /understand what enters your project/i }),
    ).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getByRole('heading', { name: /every release has a source/i })).toBeTruthy();
  });

  it('does not render the former showcase brand or slide index header', () => {
    render(<AuthShowcase />);

    expect(screen.queryByText('simplify.dev')).toBeNull();
    expect(screen.queryByText('01 / DISCOVER')).toBeNull();
  });

  it('activates a distinct motion scene for each product demonstration', () => {
    const { container } = render(<AuthShowcase />);
    const scenes = [
      ['discover', 'Show 02 / compose demonstration'],
      ['compose', 'Show 03 / install demonstration'],
      ['install', 'Show 04 / publish demonstration'],
      ['publish', 'Show 01 / discover demonstration'],
    ] as const;

    for (const [kind, nextSlide] of scenes) {
      const visual = container.querySelector(`[data-motion="${kind}"]`);
      expect(visual).toBeTruthy();
      expect(visual?.parentElement?.getAttribute('data-active')).toBe('true');
      fireEvent.click(screen.getByRole('button', { name: nextSlide }));
    }
  });

  it('keeps the selected demonstration still when reduced motion is requested', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );

    render(<AuthShowcase />);

    act(() => {
      vi.advanceTimersByTime(14000);
    });

    expect(screen.getByRole('heading', { name: /find the building block/i })).toBeTruthy();
  });

  it('continues autoplay while the pointer rests over the showcase', () => {
    render(<AuthShowcase />);
    const showcase = screen.getByRole('region', { name: 'How Simplify works' });

    fireEvent.mouseEnter(showcase);
    act(() => {
      vi.advanceTimersByTime(6999);
    });
    expect(screen.getByRole('heading', { name: /find the building block/i })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(
      screen.getByRole('heading', { name: /bring independent capabilities together/i }),
    ).toBeTruthy();
  });

  it('keeps autoplay paused when the pointer leaves a focused control', () => {
    render(<AuthShowcase />);
    const showcase = screen.getByRole('region', { name: 'How Simplify works' });
    const control = screen.getByRole('button', { name: 'Show 01 / discover demonstration' });

    fireEvent.focus(control);
    fireEvent.mouseEnter(showcase);
    fireEvent.mouseLeave(showcase);

    act(() => {
      vi.advanceTimersByTime(14000);
    });
    expect(screen.getByRole('heading', { name: /find the building block/i })).toBeTruthy();

    fireEvent.blur(control);
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(
      screen.getByRole('heading', { name: /bring independent capabilities together/i }),
    ).toBeTruthy();
  });

  it('allows direct selection of each demonstration', () => {
    render(<AuthShowcase />);

    fireEvent.click(screen.getByRole('button', { name: 'Show 03 / install demonstration' }));
    expect(
      screen.getByRole('heading', { name: /understand what enters your project/i }),
    ).toBeTruthy();
  });
});
