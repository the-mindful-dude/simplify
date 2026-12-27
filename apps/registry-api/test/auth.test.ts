import { createSign, generateKeyPairSync } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

import {
  createSessionTokenVerifier,
  loadSessionTokenConfig,
  SessionAuthenticationError,
} from '../src/auth.js';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = publicKey.export({ format: 'jwk' });
const config = {
  jwksUrl: 'https://auth.example.test/api/auth/jwks',
  issuer: 'https://auth.example.test',
  audience: 'simplify-registry-api',
};

function token(overrides: Record<string, unknown> = {}, signingKey = privateKey): string {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'key-1', typ: 'JWT' })).toString(
    'base64url',
  );
  const claims = Buffer.from(
    JSON.stringify({
      sub: 'user_123',
      iss: config.issuer,
      aud: config.audience,
      exp: 2_000_000_000,
      ...overrides,
    }),
  ).toString('base64url');
  const payload = `${header}.${claims}`;
  const signer = createSign('RSA-SHA256');
  signer.update(payload);
  signer.end();
  return `${payload}.${signer.sign(signingKey).toString('base64url')}`;
}

function fetchKeys() {
  return vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          keys: [{ ...jwk, kid: 'key-1', use: 'sig', alg: 'RS256' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  );
}

describe('session token verifier', () => {
  it('derives the actor from a valid signed identity token and caches JWKS', async () => {
    const fetcher = fetchKeys();
    const verifier = createSessionTokenVerifier(config, {
      fetcher,
      now: () => 1_900_000_000_000,
    });

    await expect(verifier(token())).resolves.toEqual({ userId: 'user_123' });
    await expect(verifier(token())).resolves.toEqual({ userId: 'user_123' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ iss: 'https://attacker.example' }, 'issuer'],
    [{ aud: 'another-api' }, 'audience'],
    [{ exp: 1_800_000_000 }, 'expiry'],
    [{ nbf: 1_950_000_000 }, 'not-before'],
    [{ sub: '' }, 'subject'],
  ])('rejects invalid %s claims', async (claims) => {
    const verifier = createSessionTokenVerifier(config, {
      fetcher: fetchKeys(),
      now: () => 1_900_000_000_000,
    });
    await expect(verifier(token(claims))).rejects.toBeInstanceOf(SessionAuthenticationError);
  });

  it('rejects a token signed by a key outside the configured JWKS', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const verifier = createSessionTokenVerifier(config, {
      fetcher: fetchKeys(),
      now: () => 1_900_000_000_000,
    });
    await expect(verifier(token({}, other.privateKey))).rejects.toMatchObject({
      code: 'invalid_token',
    });
  });

  it('rejects malformed tokens before requesting signing keys', async () => {
    const fetcher = fetchKeys();
    const verifier = createSessionTokenVerifier(config, { fetcher });
    await expect(verifier('not-a-jwt')).rejects.toMatchObject({ code: 'invalid_token' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('fails closed when the identity provider is unavailable', async () => {
    const verifier = createSessionTokenVerifier(config, {
      fetcher: vi.fn(async () => new Response(null, { status: 503 })),
    });
    await expect(verifier(token())).rejects.toMatchObject({
      code: 'verification_unavailable',
    });
  });
});

describe('session token configuration', () => {
  it('allows plain HTTP JWKS only for localhost outside production', () => {
    expect(
      loadSessionTokenConfig({
        NODE_ENV: 'development',
        AUTH_JWKS_URL: 'http://localhost:3000/.well-known/jwks.json',
        AUTH_ISSUER: 'http://localhost:3000',
        AUTH_AUDIENCE: 'simplify-registry-api',
      }),
    ).toMatchObject({ jwksUrl: 'http://localhost:3000/.well-known/jwks.json' });
  });

  it('rejects plain HTTP JWKS in production and for non-local hosts', () => {
    expect(() =>
      loadSessionTokenConfig({
        NODE_ENV: 'production',
        AUTH_JWKS_URL: 'http://localhost:3000/.well-known/jwks.json',
        AUTH_ISSUER: 'http://localhost:3000',
        AUTH_AUDIENCE: 'simplify-registry-api',
      }),
    ).toThrow(/must use HTTPS/);
    expect(() =>
      loadSessionTokenConfig({
        NODE_ENV: 'development',
        AUTH_JWKS_URL: 'http://auth.example.test/.well-known/jwks.json',
        AUTH_ISSUER: 'http://auth.example.test',
        AUTH_AUDIENCE: 'simplify-registry-api',
      }),
    ).toThrow(/must use HTTPS/);
  });
});
