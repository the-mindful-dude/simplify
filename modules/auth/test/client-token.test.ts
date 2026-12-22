import { describe, expect, it, vi } from 'vitest';

import {
  clearRegistryApiAccessTokenCache,
  getRegistryApiAccessToken,
  RegistryApiTokenError,
} from '../src/client.js';

function tokenResponse(accessToken = 'signed-token', expiresIn = 300) {
  return new Response(JSON.stringify({ accessToken, tokenType: 'Bearer', expiresIn }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('registry API browser token client', () => {
  it('deduplicates concurrent exchanges and caches the token in memory', async () => {
    clearRegistryApiAccessTokenCache();
    const fetcher = vi.fn(async () => tokenResponse());
    const [first, second] = await Promise.all([
      getRegistryApiAccessToken({ fetcher }),
      getRegistryApiAccessToken({ fetcher }),
    ]);

    expect(first).toBe('signed-token');
    expect(second).toBe(first);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      '/api/auth/token',
      expect.objectContaining({
        credentials: 'same-origin',
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      }),
    );
    await expect(getRegistryApiAccessToken({ fetcher })).resolves.toBe(first);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('refreshes before a cached token enters its final fifteen seconds', async () => {
    clearRegistryApiAccessTokenCache();
    let now = 1_900_000_000_000;
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse('first-token', 30))
      .mockResolvedValueOnce(tokenResponse('second-token', 300));

    await expect(getRegistryApiAccessToken({ fetcher, now: () => now })).resolves.toBe(
      'first-token',
    );
    now += 16_000;
    await expect(getRegistryApiAccessToken({ fetcher, now: () => now })).resolves.toBe(
      'second-token',
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('clears cached credentials after sign-out', async () => {
    clearRegistryApiAccessTokenCache();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse('before-sign-out'))
      .mockResolvedValueOnce(tokenResponse('after-sign-out'));

    await getRegistryApiAccessToken({ fetcher });
    clearRegistryApiAccessTokenCache();
    await expect(getRegistryApiAccessToken({ fetcher })).resolves.toBe('after-sign-out');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('distinguishes an expired browser session from an unavailable token service', async () => {
    clearRegistryApiAccessTokenCache();
    await expect(
      getRegistryApiAccessToken({
        fetcher: vi.fn(async () => new Response(null, { status: 401 })),
      }),
    ).rejects.toMatchObject({
      code: 'authentication_required',
    });

    await expect(
      getRegistryApiAccessToken({
        fetcher: vi.fn(async () => new Response(null, { status: 503 })),
      }),
    ).rejects.toMatchObject({ code: 'token_unavailable' });
  });

  it('rejects malformed or unsafe token responses', async () => {
    clearRegistryApiAccessTokenCache();
    await expect(
      getRegistryApiAccessToken({
        fetcher: vi.fn(async () => new Response('not-json', { status: 200 })),
      }),
    ).rejects.toMatchObject({ code: 'invalid_token_response' });

    await expect(
      getRegistryApiAccessToken({
        fetcher: vi.fn(
          async () =>
            new Response(
              JSON.stringify({
                accessToken: 'token',
                tokenType: 'Bearer',
                expiresIn: 3600,
              }),
              { status: 200 },
            ),
        ),
      }),
    ).rejects.toMatchObject({ code: 'invalid_token_response' });
  });
});
