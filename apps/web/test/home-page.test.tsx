// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import HomePage from '../app/page';

afterEach(cleanup);

describe('public homepage', () => {
  it('explains the registry with a single clear primary heading and real discovery links', () => {
    render(<HomePage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Build with more than components.' }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole('link', { name: /explore the registry/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy();
  });

  it('provides a native, keyboard-operable mobile navigation without a decorative sidebar', () => {
    const { container } = render(<HomePage />);
    const menu = container.querySelector('details');

    expect(menu).not.toBeNull();
    expect(within(menu as HTMLElement).getByText('Menu')).toBeTruthy();
    expect(menu?.querySelector('summary')?.getAttribute('aria-label')).toBe('Toggle navigation');

    const mobileNavigation = menu?.querySelector('nav');
    expect(mobileNavigation?.getAttribute('aria-label')).toBe('Mobile navigation');
    expect(mobileNavigation?.querySelectorAll('a')).toHaveLength(4);
    expect(container.querySelector('.visualRail')).toBeNull();
  });

  it('keeps all primary content sections addressable from the page navigation', () => {
    const { container } = render(<HomePage />);

    expect(container.querySelector('#how-it-works')).not.toBeNull();
    expect(container.querySelector('#asset-types')).not.toBeNull();
    expect(
      screen.getByRole('link', { name: 'How it works' }).getAttribute('href'),
    ).toBe('#how-it-works');
    expect(
      screen.getByRole('link', { name: 'Asset types' }).getAttribute('href'),
    ).toBe('#asset-types');
  });
});
