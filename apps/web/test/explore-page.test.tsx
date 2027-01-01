// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { getPublicCatalogMock } = vi.hoisted(() => ({ getPublicCatalogMock: vi.fn() }));

vi.mock('../lib/public-registry', () => ({
  getPublicCatalog: getPublicCatalogMock,
  PublicRegistryError: class PublicRegistryError extends Error {
    constructor(
      message: string,
      readonly code: string,
    ) {
      super(message);
    }
  },
}));

import ExplorePage from '../app/explore/page';
import { PublicRegistryError } from '../lib/public-registry';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const asset = {
  id: 'blocks/agent-chat',
  category: 'blocks' as const,
  name: 'Agent Chat',
  description: 'A reusable conversation block.',
  version: '1.2.0',
  publisher: 'demo',
  status: 'community',
  targets: [{ language: 'typescript', framework: 'react' }],
  license: 'MIT',
  artifactIntegrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
  artifactSize: 1200,
  publishedAt: '2026-12-20T10:00:00.000Z',
};

describe('public Explore route', () => {
  it('renders catalog records and preserves filters in cursor pagination', async () => {
    getPublicCatalogMock.mockResolvedValue({ assets: [asset], nextCursor: 'next/page' });

    render(
      await ExplorePage({
        searchParams: Promise.resolve({ q: 'agent', publisher: 'demo', category: 'blocks' }),
      }),
    );

    expect(screen.getByRole('heading', { name: 'Explore assets' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Agent Chat/ }).getAttribute('href')).toBe(
      '/assets/demo/blocks/agent-chat',
    );
    expect(screen.getByRole('link', { name: /Load more assets/ }).getAttribute('href')).toContain(
      'q=agent',
    );
    expect(getPublicCatalogMock).toHaveBeenCalledWith({
      query: 'agent',
      publisher: 'demo',
      category: 'blocks',
    });
  });

  it('renders an actionable unavailable state when the registry API cannot be reached', async () => {
    getPublicCatalogMock.mockRejectedValue(new Error('connection refused'));

    render(await ExplorePage({ searchParams: Promise.resolve({}) }));

    expect(screen.getByRole('alert').textContent).toContain('Catalog unavailable');
    expect(screen.getByText(/could not be loaded/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Retry catalog request' }).getAttribute('href')).toBe(
      '/explore',
    );
  });

  it('explains missing production API configuration separately from transient outages', async () => {
    getPublicCatalogMock.mockRejectedValue(
      new PublicRegistryError('missing configuration', 'not_configured'),
    );

    render(await ExplorePage({ searchParams: Promise.resolve({}) }));

    expect(screen.getByText(/REGISTRY_API_URL/)).toBeTruthy();
  });

  it('renders a clear empty state for a successful empty catalog response', async () => {
    getPublicCatalogMock.mockResolvedValue({ assets: [], nextCursor: null });

    render(await ExplorePage({ searchParams: Promise.resolve({}) }));

    expect(screen.getByText('No assets match those filters.')).toBeTruthy();
  });
});
