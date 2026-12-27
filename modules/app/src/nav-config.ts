import { APP_ROUTES } from '@simplify-dev/module-core';
import type { NavContribution } from '@simplify-dev/module-core';
import type { IconName } from '@simplify-dev/ui';

/**
 * A navigation item is domain data plus a curated design-system glyph. The
 * glyph is presentation metadata owned by the shell, never by a domain module.
 */
export interface NavItem extends NavContribution {
  readonly icon: IconName;
}

/** One declarative sidebar group. Groups own no state and no components. */
export interface NavGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly NavItem[];
}

const navItem = (
  id: string,
  label: string,
  href: string,
  group: string,
  order: number,
  icon: IconName,
): NavItem => ({ id, label, href, group, order, icon });

/**
 * The single navigation config. Domain modules contribute `NavContribution[]`
 * through the composition root; they never export navigation components.
 */
export const navConfig: Readonly<{ readonly groups: readonly NavGroup[] }> = Object.freeze({
  groups: Object.freeze([
    Object.freeze({
      id: 'discover',
      label: 'Discover',
      items: Object.freeze([
        navItem('home', 'Overview', APP_ROUTES.home, 'discover', 0, 'house'),
        navItem('explore', 'Explore assets', APP_ROUTES.explore, 'discover', 1, 'search'),
        navItem('docs', 'Documentation', APP_ROUTES.docs, 'discover', 2, 'book-open'),
      ]),
    }),
    Object.freeze({
      id: 'build',
      label: 'Build',
      items: Object.freeze([
        navItem('dashboard', 'Dashboard', APP_ROUTES.dashboard, 'build', 0, 'layout-grid'),
        navItem('library', 'Library', APP_ROUTES.dashboardLibrary, 'build', 1, 'package'),
        navItem(
          'collections',
          'Collections',
          APP_ROUTES.dashboardCollections,
          'build',
          2,
          'layers',
        ),
        navItem(
          'compositions',
          'Compositions',
          APP_ROUTES.dashboardCompositions,
          'build',
          3,
          'component',
        ),
        navItem('publishers', 'Publishers', APP_ROUTES.dashboardPublishers, 'build', 4, 'user'),
        navItem(
          'analytics',
          'Analytics',
          APP_ROUTES.dashboardAnalytics,
          'build',
          5,
          'sliders-horizontal',
        ),
      ]),
    }),
    Object.freeze({
      id: 'manage',
      label: 'Manage',
      items: Object.freeze([
        navItem('settings', 'Settings', APP_ROUTES.settings, 'manage', 0, 'settings'),
        navItem('activity', 'Activity', APP_ROUTES.dashboardActivity, 'manage', 1, 'inbox'),
        navItem('projects', 'Projects', APP_ROUTES.dashboardProjects, 'manage', 2, 'folder'),
        navItem('credentials', 'Credentials', APP_ROUTES.dashboardCredentials, 'manage', 3, 'code'),
        navItem('login', 'Sign in', APP_ROUTES.login, 'manage', 4, 'arrow-right'),
      ]),
    }),
  ]),
});

const CONTRIBUTION_ICONS: Readonly<Record<string, IconName>> = {
  browse: 'search',
  libraries: 'package',
  status: 'circle-check',
  register: 'plus',
  'forgot-password': 'log-out',
};

/** Deterministic byte-order comparison so group and item order is reproducible. */
function compareLabels(left: NavItem, right: NavItem): number {
  if (left.order !== undefined && right.order !== undefined && left.order !== right.order) {
    return left.order - right.order;
  }
  if (left.label === right.label) return 0;
  return left.label < right.label ? -1 : 1;
}

/**
 * Merge base navigation with data contributions. Duplicate ids are ignored so
 * a contribution cannot silently replace a canonical route; new groups are
 * appended after the configured groups.
 */
export function buildNavGroups(
  contributions: readonly NavContribution[] = [],
): readonly NavGroup[] {
  const byGroup = new Map<string, NavItem[]>();
  for (const group of navConfig.groups) {
    byGroup.set(group.id, [...group.items]);
  }

  for (const contribution of contributions) {
    const items = byGroup.get(contribution.group) ?? [];
    if (items.some((item) => item.id === contribution.id)) continue;
    items.push({
      ...contribution,
      icon: CONTRIBUTION_ICONS[contribution.id] ?? 'box',
    });
    byGroup.set(contribution.group, items);
  }

  const configured = navConfig.groups.map((group) => ({
    id: group.id,
    label: group.label,
    items: [...(byGroup.get(group.id) ?? [])].sort(compareLabels),
  }));

  const contributed = [...byGroup.entries()]
    .filter(([id]) => !navConfig.groups.some((group) => group.id === id))
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([id, items]) => ({
      id,
      label: id,
      items: [...items].sort(compareLabels),
    }));

  return [...configured, ...contributed];
}

/** Whether a navigation item represents the current route. */
export function isNavItemActive(item: NavItem, currentPath: string): boolean {
  if (item.href === '/' || item.href.includes('#')) {
    return item.href === currentPath;
  }
  return currentPath === item.href || currentPath.startsWith(`${item.href}/`);
}
