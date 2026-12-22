import { createPrivateKey, createPublicKey, randomUUID, sign } from 'node:crypto';
import type { JsonWebKey } from 'node:crypto';

export interface ApiTokenConfig {
  readonly privateKey: string;
  readonly keyId: string;
  readonly issuer: string;
  readonly audience: string;
  readonly ttlSeconds?: number;
}

export interface ApiAccessToken {
  readonly accessToken: string;
  readonly tokenType: 'Bearer';
  readonly expiresIn: number;
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function resolvePrivateKey(value: string) {
  return createPrivateKey(value.replace(/\\n/g, '\n'));
}

function validateConfig(config: ApiTokenConfig): number {
  const ttl = config.ttlSeconds ?? 300;
  if (
    !config.privateKey.trim() ||
    !config.keyId.trim() ||
    !config.issuer.trim() ||
    !config.audience.trim()
  ) {
    throw new Error('API token signing requires a private key, key ID, issuer and audience.');
  }
  if (!Number.isInteger(ttl) || ttl < 30 || ttl > 600) {
    throw new Error('API access-token lifetime must be between 30 and 600 seconds.');
  }
  return ttl;
}

export function createApiAccessToken(
  userId: string,
  config: ApiTokenConfig,
  now = Date.now(),
): ApiAccessToken {
  if (!userId.trim() || userId.length > 256) {
    throw new Error('A valid authenticated user ID is required to issue an API token.');
  }
  const ttl = validateConfig(config);
  const issuedAt = Math.floor(now / 1000);
  const header = encode({ alg: 'RS256', kid: config.keyId, typ: 'JWT' });
  const claims = encode({
    sub: userId,
    iss: config.issuer,
    aud: config.audience,
    iat: issuedAt,
    exp: issuedAt + ttl,
    jti: randomUUID(),
  });
  const signingInput = `${header}.${claims}`;
  const signature = sign(
    'RSA-SHA256',
    Buffer.from(signingInput),
    resolvePrivateKey(config.privateKey),
  );
  return {
    accessToken: `${signingInput}.${signature.toString('base64url')}`,
    tokenType: 'Bearer',
    expiresIn: ttl,
  };
}

export function createApiJwks(config: ApiTokenConfig): { readonly keys: readonly JsonWebKey[] } {
  validateConfig(config);
  const publicKey = createPublicKey(resolvePrivateKey(config.privateKey));
  const jwk = publicKey.export({ format: 'jwk' });
  return {
    keys: [
      {
        ...jwk,
        kid: config.keyId,
        use: 'sig',
        alg: 'RS256',
        key_ops: ['verify'],
      },
    ],
  };
}
