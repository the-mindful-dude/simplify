import { describe, expect, it } from 'vitest';
import { APP_ROUTES } from '@simplify-dev/module-core';

import { buildNavGroups, isNavItemActive, navConfig } from '../src/nav-config.js';

describe('navConfig', () => {
  it('defines the canonical grouped navigation shape', () => {
    expect(navConfig.groups.map((group) => group.id)).toEqual(['discover', 'build', 'manage']);
    expect(navConfig.groups[0]?.items.map((item) => item.id)).toEqual(['home', 'explore', 'docs']);

    const items = navConfig.groups.flatMap((group) => group.items);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    expect(new Set(items.map((item) => item.href)).size).toBe(items.length);
    expect(items.find((item) => item.id === 'home')?.href).toBe(APP_ROUTES.home);
  });
});

describe('buildNavGroups', () => {
  it('merges contributions by group and keeps configured order first', () => {
    const groups = buildNavGroups([
      { id: 'register', label: 'Register', href: APP_ROUTES.register, group: 'manage', order: 99 },
      {
        id: 'browse',
        label: 'Browse assets',
        href: APP_ROUTES.explore,
        group: 'discover',
        order: 50,
      },
    ]);

    const manage = groups.find((group) => group.id === 'manage');
    expect(manage?.items.some((item) => item.id === 'register')).toBe(true);

    const discover = groups.find((group) => group.id === 'discover');
    expect(discover?.items.some((item) => item.id === 'browse')).toBe(true);
  });

  it('dedupes contribution ids and falls back to a known icon', () => {
    const groups = buildNavGroups([
      { id: 'settings', label: 'Should not replace', href: '/bad', group: 'manage' },
      { id: 'mystery', label: 'Mystery', href: '/mystery', group: 'discover' },
    ]);

    const manage = groups.find((group) => group.id === 'manage');
    const settings = manage?.items.filter((item) => item.id === 'settings');
    expect(settings).toHaveLength(1);
    expect(settings?.[0]?.href).toBe(APP_ROUTES.settings);

    const mystery = groups
      .find((group) => group.id === 'discover')
      ?.items.find((item) => item.id === 'mystery');
    expect(mystery?.icon).toBe('box');
  });

  it('appends unknown groups after configured groups', () => {
    const groups = buildNavGroups([
      { id: 'labs-item', label: 'Labs item', href: '/labs', group: 'labs', order: 1 },
    ]);

    expect(groups[groups.length - 1]).toMatchObject({ id: 'labs', label: 'labs' });
    expect(groups[groups.length - 1]?.items[0]?.id).toBe('labs-item');
  });
});

describe('isNavItemActive', () => {
  it('matches exact routes and nested section routes', () => {
    expect(
      isNavItemActive(
        { id: 'home', label: 'Home', href: '/', group: 'discover', icon: 'house' },
        '/',
      ),
    ).toBe(true);
    expect(
      isNavItemActive(
        { id: 'home', label: 'Home', href: '/', group: 'discover', icon: 'house' },
        '/explore',
      ),
    ).toBe(false);
    expect(
      isNavItemActive(
        { id: 'dash', label: 'Dashboard', href: '/dashboard', group: 'build', icon: 'layout-grid' },
        '/dashboard',
      ),
    ).toBe(true);
    expect(
      isNavItemActive(
        { id: 'dash', label: 'Dashboard', href: '/dashboard', group: 'build', icon: 'layout-grid' },
        '/dashboard/library',
      ),
    ).toBe(true);
    expect(
      isNavItemActive(
        { id: 'dash', label: 'Dashboard', href: '/dashboard', group: 'build', icon: 'layout-grid' },
        '/dashboarding',
      ),
    ).toBe(false);
  });
});
