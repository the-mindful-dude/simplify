import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();

export interface RegistryApiTokenResponse {
  readonly accessToken: string;
  readonly tokenType: 'Bearer';
  readonly expiresIn: number;
}

export interface RegistryApiTokenOptions {
  readonly fetcher?: typeof fetch;
  readonly now?: () => number;
}

export class RegistryApiTokenError extends Error {
  constructor(
    readonly code: 'authentication_required' | 'token_unavailable' | 'invalid_token_response',
    message: string,
  ) {
    super(message);
    this.name = 'RegistryApiTokenError';
  }
}

let cachedToken: { readonly value: string; readonly expiresAt: number } | undefined;
let pendingRequest: Promise<string> | undefined;
let cacheGeneration = 0;

/**
 * Retrieves and briefly caches a registry API bearer token in memory.
 * Concurrent callers share one session exchange; credentials are never written
 * to localStorage, sessionStorage, cookies or persistent browser state.
 */
export async function getRegistryApiAccessToken(
  options: RegistryApiTokenOptions = {},
): Promise<string> {
  const fetcher = options.fetcher ?? fetch;
  const now = options.now ?? Date.now;
  const currentTime = now();

  if (cachedToken && cachedToken.expiresAt > currentTime + 15_000) {
    return cachedToken.value;
  }
  if (pendingRequest) return pendingRequest;

  const generation = cacheGeneration;
  const request = (async () => {
    let response: Response;
    try {
      response = await fetcher('/api/auth/token', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      });
    } catch {
      throw new RegistryApiTokenError(
        'token_unavailable',
        'The registry API session could not be reached.',
      );
    }

    if (response.status === 401) {
      throw new RegistryApiTokenError(
        'authentication_required',
        'Sign in is required to access this organization resource.',
      );
    }
    if (!response.ok) {
      throw new RegistryApiTokenError(
        'token_unavailable',
        'The registry API session is temporarily unavailable.',
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new RegistryApiTokenError(
        'invalid_token_response',
        'The registry API returned an invalid session response.',
      );
    }

    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('accessToken' in payload) ||
      typeof payload.accessToken !== 'string' ||
      payload.accessToken.length === 0 ||
      !('tokenType' in payload) ||
      payload.tokenType !== 'Bearer' ||
      !('expiresIn' in payload) ||
      typeof payload.expiresIn !== 'number' ||
      !Number.isInteger(payload.expiresIn) ||
      payload.expiresIn < 30 ||
      payload.expiresIn > 600
    ) {
      throw new RegistryApiTokenError(
        'invalid_token_response',
        'The registry API returned an invalid session response.',
      );
    }

    if (generation === cacheGeneration) {
      cachedToken = {
        value: payload.accessToken,
        expiresAt: now() + payload.expiresIn * 1000,
      };
    }
    return payload.accessToken;
  })();
  const trackedRequest = request.finally(() => {
    if (pendingRequest === trackedRequest) pendingRequest = undefined;
  });
  pendingRequest = trackedRequest;

  return trackedRequest;
}

/** Clears the in-memory token cache, including in-flight cache writes. */
export function clearRegistryApiAccessTokenCache(): void {
  cacheGeneration += 1;
  cachedToken = undefined;
  pendingRequest = undefined;
}
