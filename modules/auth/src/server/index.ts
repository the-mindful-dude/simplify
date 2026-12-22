import 'server-only';

import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { getDatabase, authSchema } from '@simplify-dev/database/server';
import { betterAuth } from 'better-auth';

import { createApiAccessToken, createApiJwks } from './token.js';
import type { ApiTokenConfig } from './token.js';

let authInstance: ReturnType<typeof createAuthInstance> | undefined;

function required(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) throw new Error(`${key} is required to initialize Simplify authentication.`);
  return value;
}

function trustedOrigins(env: NodeJS.ProcessEnv, baseURL: string): string[] {
  const configured = (env.BETTER_AUTH_TRUSTED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return [...new Set([new URL(baseURL).origin, ...configured])];
}

function apiTokenConfig(env: NodeJS.ProcessEnv = process.env): ApiTokenConfig {
  return {
    privateKey: required(env, 'AUTH_JWT_PRIVATE_KEY'),
    keyId: required(env, 'AUTH_JWT_KEY_ID'),
    issuer: required(env, 'AUTH_ISSUER'),
    audience: required(env, 'AUTH_AUDIENCE'),
    ttlSeconds: 300,
  };
}

function createAuthInstance() {
  const env = process.env;
  const baseURL = required(env, 'BETTER_AUTH_URL');
  const secret = required(env, 'BETTER_AUTH_SECRET');
  const githubClientId = required(env, 'GITHUB_APP_CLIENT_ID');
  const githubClientSecret = required(env, 'GITHUB_APP_CLIENT_SECRET');
  if (secret.length < 32)
    throw new Error('BETTER_AUTH_SECRET must contain at least 32 characters.');

  return betterAuth({
    appName: 'simplify.dev',
    baseURL,
    secret,
    trustedOrigins: trustedOrigins(env, baseURL),
    database: drizzleAdapter(getDatabase().db, { provider: 'pg', schema: authSchema }),
    socialProviders: {
      github: {
        clientId: githubClientId,
        clientSecret: githubClientSecret,
        scope: ['read:user', 'user:email'],
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
  });
}

/** Lazy initialization keeps production secrets out of the Next.js build step. */
export function getAuth() {
  authInstance ??= createAuthInstance();
  return authInstance;
}

export function isTrustedAuthOrigin(origin: string | null): boolean {
  if (!origin) return true;
  const baseURL = required(process.env, 'BETTER_AUTH_URL');
  return trustedOrigins(process.env, baseURL).includes(origin);
}

export function issueApiAccessToken(userId: string) {
  return createApiAccessToken(userId, apiTokenConfig());
}

export function getApiJwks() {
  return createApiJwks(apiTokenConfig());
}
