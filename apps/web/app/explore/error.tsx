'use client';

import Link from 'next/link';
import { Button } from '@simplify-dev/ui';
import { useEffect } from 'react';

import styles from '../../styles/explore.module.css';

export default function ExploreError({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  useEffect(() => {
    console.error('Explore route failed to render.', error);
  }, [error]);

  return (
    <main id="main" className={styles.page}>
      <section className={styles.emptyState} role="alert">
        <span className={styles.emptyGlyph} aria-hidden="true">
          !
        </span>
        <h1>The registry could not be opened.</h1>
        <p>
          An unexpected error interrupted this page. Your filters and account data have not been
          changed.
        </p>
        <div className={styles.errorActions}>
          <Button type="button" variant="outline" onClick={reset}>
            Try again
          </Button>
          <Link href="/">Return home</Link>
        </div>
        {error.digest ? <small>Reference: {error.digest}</small> : null}
      </section>
    </main>
  );
}
