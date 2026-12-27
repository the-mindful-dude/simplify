import { describe, expect, it } from 'vitest';
import {
  APP_ROUTES,
  RepositoryError,
  type AppRoute,
  type AsyncState,
  type NavContribution,
  type Workspace,
} from '../src/index.js';

const EXPECTED_ROUTES = {
  home: '/',
  explore: '/explore',
  assetDetail: '/assets/[slug]',
  collectionDetail: '/collections/[slug]',
  compositionDetail: '/compositions/[slug]',
  docs: '/docs',
  dashboard: '/dashboard',
  dashboardLibrary: '/dashboard/library',
  dashboardCollections: '/dashboard/collections',
  dashboardCompositions: '/dashboard/compositions',
  dashboardPublishers: '/dashboard/publishers',
  dashboardAnalytics: '/dashboard/analytics',
  settings: '/dashboard/settings',
  dashboardActivity: '/dashboard/activity',
  dashboardProjects: '/dashboard/projects',
  dashboardCredentials: '/dashboard/credentials',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
} as const;

describe('APP_ROUTES', () => {
  it('enumerates the complete public, auth and dashboard page set', () => {
    expect(APP_ROUTES).toEqual(EXPECTED_ROUTES);

    const routes: readonly AppRoute[] = Object.values(APP_ROUTES);
    expect(routes).toHaveLength(19);
  });

  it('is frozen with distinct application-relative values', () => {
    expect(Object.isFrozen(APP_ROUTES)).toBe(true);

    const routes = Object.values(APP_ROUTES);
    expect(new Set(routes).size).toBe(routes.length);

    for (const route of routes) {
      expect(route.startsWith('/')).toBe(true);
    }
  });

  it('uses a [slug] pattern only for the three detail routes', () => {
    const parameterized = Object.entries(APP_ROUTES)
      .filter(([, route]) => route.includes('[slug]'))
      .map(([key]) => key);

    expect(parameterized).toEqual(['assetDetail', 'collectionDetail', 'compositionDetail']);
  });
});

describe('RepositoryError', () => {
  it('carries a stable code, message, cause and defensive details', () => {
    const cause = new Error('socket closed');
    const details = { assetId: 'button', attemptedVersion: '1.0.0' };
    const error = new RepositoryError({
      code: 'unavailable',
      message: 'Registry source is unavailable',
      cause,
      details,
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(RepositoryError);
    expect(error.name).toBe('RepositoryError');
    expect(error.code).toBe('unavailable');
    expect(error.message).toBe('Registry source is unavailable');
    expect(error.cause).toBe(cause);
    expect(error.details).toEqual({ assetId: 'button', attemptedVersion: '1.0.0' });
    expect(Object.isFrozen(error.details)).toBe(true);

    details.assetId = 'mutated';
    expect(error.details).toEqual({ assetId: 'button', attemptedVersion: '1.0.0' });
  });

  it('has a safe empty default when details and cause are omitted', () => {
    const error = new RepositoryError({ code: 'not_found', message: 'Missing asset' });

    expect(error.details).toEqual({});
    expect(Object.isFrozen(error.details)).toBe(true);
    expect(error.cause).toBeUndefined();
  });
});

describe('AsyncState', () => {
  it('discriminates loading, empty, error and success states', () => {
    const error = new RepositoryError({ code: 'invalid_input', message: 'Bad filter' });
    const states: readonly AsyncState<{ id: string }>[] = [
      { status: 'loading' },
      { status: 'empty' },
      { status: 'error', error },
      { status: 'success', data: { id: 'button' } },
    ];

    expect(states.map((state) => state.status)).toEqual(['loading', 'empty', 'error', 'success']);

    const errorState = states[2];
    const successState = states[3];
    if (errorState?.status === 'error' && successState?.status === 'success') {
      expect(errorState.error).toBe(error);
      expect(successState.data.id).toBe('button');
      return;
    }

    throw new Error('AsyncState variants did not narrow by status as expected');
  });
});

describe('navigation and workspace contracts', () => {
  it('accepts contribution and workspace data with no framework or transport dependencies', () => {
    const contribution: NavContribution = {
      id: 'registry:explore',
      label: 'Explore',
      href: APP_ROUTES.explore,
      group: 'discover',
      order: 10,
    };
    const workspace: Workspace = {
      id: 'local',
      label: 'Local workspace',
      description: 'Fixture-backed local workspace',
    };

    expect(contribution.href).toBe('/explore');
    expect(workspace.id).toBe('local');
  });
});
