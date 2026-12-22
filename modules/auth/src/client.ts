import { createAuthClient } from 'better-auth/react';

/** Browser-safe Better Auth client; no database or server configuration. */
export const authClient = createAuthClient();
