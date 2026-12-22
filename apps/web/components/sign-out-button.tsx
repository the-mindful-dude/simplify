'use client';

import {
  authClient,
  clearRegistryApiAccessTokenCache,
} from '@simplify-dev/module-auth/client';
import { Button } from '@simplify-dev/ui';
import { useState } from 'react';

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    clearRegistryApiAccessTokenCache();
    setPending(true);
    setError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError('Sign out could not be completed. Try again.');
        setPending(false);
        return;
      }
      window.location.assign('/');
    } catch {
      setError('Sign out could not be completed. Try again.');
      setPending(false);
    }
  }

  return (
    <div>
      <Button variant="outline" size="sm" loading={pending} onClick={signOut}>
        Sign out
      </Button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  );
}
