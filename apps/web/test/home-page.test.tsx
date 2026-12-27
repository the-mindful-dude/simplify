// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  it('provides keyboard-operable mobile navigation without a decorative sidebar', async () => {
    const { container } = render(<HomePage />);
    const trigger = screen.getByRole('button', { name: 'Toggle navigation' });

    expect(trigger).toBeTruthy();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(container.querySelector('.visualRail')).toBeNull();

    fireEvent.keyDown(trigger, { key: 'Enter' });

    expect(await screen.findByRole('menu')).toBeTruthy();
    expect(await screen.findByRole('menuitem', { name: 'Explore the registry' })).toBeTruthy();
    expect(await screen.findByRole('menuitem', { name: 'How it works' })).toBeTruthy();
    expect(await screen.findByRole('menuitem', { name: 'Asset types' })).toBeTruthy();
    expect(await screen.findByRole('menuitem', { name: 'Studio sign in' })).toBeTruthy();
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
