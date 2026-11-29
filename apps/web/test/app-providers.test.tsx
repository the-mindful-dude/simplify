// @vitest-environment jsdom
import { APP_ROUTES } from '@simplify-dev/module-core';
import { useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import NotFound from '../app/not-found';
import { AppProviders } from '../components/app-providers';

afterEach(cleanup);

function QueryProbe({ onClient }: { readonly onClient: (client: QueryClient) => void }): ReactNode {
  const client = useQueryClient();
  onClient(client);
  return <span>query ready</span>;
}

describe('AppProviders', () => {
  it('provides a client with the core factory defaults to child hooks', () => {
    let observed: QueryClient | undefined;

    render(
      <AppProviders>
        <QueryProbe
          onClient={(client) => {
            observed = client;
          }}
        />
      </AppProviders>,
    );

    expect(screen.getByText('query ready')).toBeTruthy();
    expect(observed?.getDefaultOptions().queries).toEqual({
      staleTime: 30_000,
      gcTime: 5 * 60_000,
    });
  });

  it('keeps one client per provider instance instead of sharing a module-global cache', () => {
    const first: QueryClient[] = [];

    const { rerender, unmount } = render(
      <AppProviders>
        <QueryProbe
          onClient={(client) => {
            first.push(client);
          }}
        />
      </AppProviders>,
    );
    rerender(
      <AppProviders>
        <QueryProbe
          onClient={(client) => {
            first.push(client);
          }}
        />
      </AppProviders>,
    );

    expect(first).toHaveLength(2);
    expect(first[0]).toBe(first[1]);

    unmount();

    const second: QueryClient[] = [];
    render(
      <AppProviders>
        <QueryProbe
          onClient={(client) => {
            second.push(client);
          }}
        />
      </AppProviders>,
    );

    expect(second[0]).toBeDefined();
    expect(second[0]).not.toBe(first[0]);
  });
});

describe('web route contract', () => {
  it('builds the not-found return link from APP_ROUTES.home', () => {
    render(<NotFound />);

    const link = screen.getByRole('link', { name: 'Return to registry' });
    expect(link.getAttribute('href')).toBe(`${APP_ROUTES.home}#top`);
  });
});
