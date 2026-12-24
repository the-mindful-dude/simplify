import { generateKeyPairSync, verify } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { createApiAccessToken, createApiJwks } from '../src/server/token.js';

function createConfig() {
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
  return {
    config: {
      privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
      keyId: 'simplify-test-key',
      issuer: 'https://simplify.example.test',
      audience: 'simplify-registry-api',
      ttlSeconds: 300,
    },
    publicKey: pair.publicKey,
  };
}

describe('registry API token issuance', () => {
  it('issues a verifiable RS256 token with a bounded lifetime and stable user subject', () => {
    const { config, publicKey } = createConfig();
    const now = 1_900_000_000_000;
    const issued = createApiAccessToken('user_123', config, now);
    const [header, claims, signature] = issued.accessToken.split('.');
    const input = `${header}.${claims}`;

    expect(issued).toMatchObject({ tokenType: 'Bearer', expiresIn: 300 });
    expect(
      verify('RSA-SHA256', Buffer.from(input), publicKey, Buffer.from(signature!, 'base64url')),
    ).toBe(true);
    expect(JSON.parse(Buffer.from(header!, 'base64url').toString())).toMatchObject({
      alg: 'RS256',
      kid: 'simplify-test-key',
    });
    expect(JSON.parse(Buffer.from(claims!, 'base64url').toString())).toMatchObject({
      sub: 'user_123',
      iss: 'https://simplify.example.test',
      aud: 'simplify-registry-api',
      iat: 1_900_000_000,
      exp: 1_900_000_300,
    });
  });

  it('publishes the matching public JWK without private key material', () => {
    const { config } = createConfig();
    const jwks = createApiJwks(config);
    expect(jwks.keys).toHaveLength(1);
    expect(jwks.keys[0]).toMatchObject({
      kid: 'simplify-test-key',
      use: 'sig',
      alg: 'RS256',
      key_ops: ['verify'],
    });
    expect(jwks.keys[0]).not.toHaveProperty('d');
    expect(jwks.keys[0]).toHaveProperty('n');
    expect(jwks.keys[0]).toHaveProperty('e');
  });

  it('rejects invalid user IDs and unsafe token lifetimes', () => {
    const { config } = createConfig();
    expect(() => createApiAccessToken('', config)).toThrow(/user ID/);
    expect(() => createApiAccessToken('user_123', { ...config, ttlSeconds: 3600 })).toThrow(
      /between 30 and 600 seconds/,
    );
  });

  it('accepts escaped PEM newlines from environment files', () => {
    const { config } = createConfig();
    const escaped = { ...config, privateKey: config.privateKey.replace(/\n/g, '\\n') };
    expect(createApiAccessToken('user_123', escaped).accessToken.split('.')).toHaveLength(3);
  });
});
