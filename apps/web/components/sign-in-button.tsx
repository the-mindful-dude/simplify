'use client';

import { Button } from '@simplify-dev/ui';
import { useState } from 'react';

import { authClient } from '@simplify-dev/module-auth/client';
import styles from './sign-in-button.module.css';

export function SignInButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setPending(true);
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: 'github',
        callbackURL: '/studio',
      });
      if (result.error) {
        setError(result.error.message ?? 'GitHub sign-in could not be started.');
      }
    } catch {
      setError('GitHub sign-in is temporarily unavailable. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.actions}>
      <Button fullWidth size="lg" loading={pending} onClick={signIn}>
        Continue with GitHub
      </Button>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
