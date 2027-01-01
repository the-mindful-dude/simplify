// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import HomePage from '../app/page';

afterEach(cleanup);

describe('public homepage', () => {
  it('explains the registry with a single clear primary heading and real discovery links', () => {
    render(<HomePage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Build with more than components.' }),
    ).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /explore the registry/i }).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy();
  });

  it('keeps primary navigation available without a decorative sidebar', () => {
    const { container } = render(<HomePage />);
    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    const links = [...navigation.querySelectorAll('a')].map((link) => link.getAttribute('href'));

    expect(links).toEqual(['/explore', '#how-it-works', '#asset-types']);
    expect(container.querySelector('.mobileMenu')).toBeNull();
    expect(container.querySelector('.visualRail')).toBeNull();
  });

  it('keeps all primary content sections addressable from the page navigation', () => {
    const { container } = render(<HomePage />);

    expect(container.querySelector('#how-it-works')).not.toBeNull();
    expect(container.querySelector('#asset-types')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'How it works' }).getAttribute('href')).toBe(
      '#how-it-works',
    );
    expect(screen.getByRole('link', { name: 'Asset types' }).getAttribute('href')).toBe(
      '#asset-types',
    );
  });
});
