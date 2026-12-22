import { createPublicKey, verify as verifySignature } from 'node:crypto';
import type { JsonWebKey } from 'node:crypto';

export interface SessionIdentity {
  readonly userId: string;
}

export interface SessionTokenConfig {
  readonly jwksUrl: string;
  readonly issuer: string;
  readonly audience: string;
}

export interface SessionTokenVerifierOptions {
  readonly fetcher?: typeof fetch;
  readonly now?: () => number;
  readonly cacheTtlMs?: number;
}

export class SessionAuthenticationError extends Error {
  constructor(
    readonly code: 'missing_token' | 'invalid_token' | 'verification_unavailable',
    message: string,
  ) {
    super(message);
    this.name = 'SessionAuthenticationError';
  }
}

interface JwtHeader {
  readonly alg?: string;
  readonly kid?: string;
  readonly typ?: string;
}

interface JwtClaims {
  readonly sub?: string;
  readonly iss?: string;
  readonly aud?: string | readonly string[];
  readonly exp?: number;
  readonly nbf?: number;
}

interface JwkSet {
  readonly keys?: readonly JsonWebKey[];
}

function decodeJson<T>(value: string): T {
  try {
    return JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as T;
  } catch {
    throw new SessionAuthenticationError('invalid_token', 'The bearer token is malformed.');
  }
}

function isAudienceMatch(audience: JwtClaims['aud'], expected: string): boolean {
  return typeof audience === 'string'
    ? audience === expected
    : Array.isArray(audience) && audience.includes(expected);
}

export function loadSessionTokenConfig(env: NodeJS.ProcessEnv): SessionTokenConfig {
  const jwksUrl = env.AUTH_JWKS_URL?.trim();
  const issuer = env.AUTH_ISSUER?.trim();
  const audience = env.AUTH_AUDIENCE?.trim();

  if (!jwksUrl || !issuer || !audience) {
    throw new SessionAuthenticationError(
      'verification_unavailable',
      'AUTH_JWKS_URL, AUTH_ISSUER and AUTH_AUDIENCE must be configured.',
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(jwksUrl);
  } catch {
    throw new SessionAuthenticationError(
      'verification_unavailable',
      'AUTH_JWKS_URL must be an absolute HTTPS URL.',
    );
  }
  const localDevelopmentHttp =
    env.NODE_ENV !== 'production' &&
    parsedUrl.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname);
  if (parsedUrl.protocol !== 'https:' && !localDevelopmentHttp) {
    throw new SessionAuthenticationError(
      'verification_unavailable',
      'AUTH_JWKS_URL must use HTTPS except for localhost during non-production development.',
    );
  }

  return { jwksUrl: parsedUrl.toString(), issuer, audience };
}

export function createSessionTokenVerifier(
  config: SessionTokenConfig,
  options: SessionTokenVerifierOptions = {},
): (token: string) => Promise<SessionIdentity> {
  const fetcher = options.fetcher ?? fetch;
  const now = options.now ?? Date.now;
  const cacheTtlMs = options.cacheTtlMs ?? 5 * 60 * 1000;
  let cachedKeys: readonly JsonWebKey[] = [];
  let cacheExpiresAt = 0;
  let pendingRefresh: Promise<readonly JsonWebKey[]> | undefined;

  async function getKeys(): Promise<readonly JsonWebKey[]> {
    if (cachedKeys.length > 0 && now() < cacheExpiresAt) return cachedKeys;
    if (!pendingRefresh) {
      pendingRefresh = (async () => {
        let response: Response;
        try {
          response = await fetcher(config.jwksUrl, {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(5_000),
          });
        } catch {
          throw new SessionAuthenticationError(
            'verification_unavailable',
            'The identity provider signing keys could not be reached.',
          );
        }
        if (!response.ok) {
          throw new SessionAuthenticationError(
            'verification_unavailable',
            'The identity provider signing keys are unavailable.',
          );
        }
        let document: JwkSet;
        try {
          document = (await response.json()) as JwkSet;
        } catch {
          throw new SessionAuthenticationError(
            'verification_unavailable',
            'The identity provider returned an invalid signing-key document.',
          );
        }
        if (!Array.isArray(document.keys) || document.keys.length === 0) {
          throw new SessionAuthenticationError(
            'verification_unavailable',
            'The identity provider did not publish any signing keys.',
          );
        }
        cachedKeys = document.keys;
        cacheExpiresAt = now() + cacheTtlMs;
        return cachedKeys;
      })().finally(() => {
        pendingRefresh = undefined;
      });
    }
    return pendingRefresh;
  }

  return async (token: string): Promise<SessionIdentity> => {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some((part) => part.length === 0)) {
      throw new SessionAuthenticationError('invalid_token', 'The bearer token is malformed.');
    }

    const header = decodeJson<JwtHeader>(parts[0]!);
    const claims = decodeJson<JwtClaims>(parts[1]!);
    if (header.alg !== 'RS256' || !header.kid) {
      throw new SessionAuthenticationError(
        'invalid_token',
        'The bearer token algorithm is not accepted.',
      );
    }

    const currentTime = Math.floor(now() / 1000);
    if (
      claims.iss !== config.issuer ||
      !isAudienceMatch(claims.aud, config.audience) ||
      typeof claims.sub !== 'string' ||
      claims.sub.trim().length === 0 ||
      claims.sub.length > 256 ||
      typeof claims.exp !== 'number' ||
      claims.exp <= currentTime ||
      (typeof claims.nbf === 'number' && claims.nbf > currentTime)
    ) {
      throw new SessionAuthenticationError('invalid_token', 'The bearer token claims are invalid.');
    }

    const keys = await getKeys();
    const jwk = keys.find(
      (key) => key.kid === header.kid && key.kty === 'RSA' && key.use !== 'enc',
    );
    if (!jwk) {
      throw new SessionAuthenticationError(
        'invalid_token',
        'The bearer token signing key is unknown.',
      );
    }

    let valid = false;
    try {
      const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
      valid = verifySignature(
        'RSA-SHA256',
        Buffer.from(`${parts[0]}.${parts[1]}`),
        publicKey,
        Buffer.from(parts[2]!, 'base64url'),
      );
    } catch {
      valid = false;
    }
    if (!valid) {
      throw new SessionAuthenticationError(
        'invalid_token',
        'The bearer token signature is invalid.',
      );
    }

    return { userId: claims.sub };
  };
}
