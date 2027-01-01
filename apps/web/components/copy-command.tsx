'use client';

import { useState } from 'react';
import { Button } from '@simplify-dev/ui';

import styles from '../styles/copy-command.module.css';

export function CopyCommand({
  value,
  label = 'Copy command',
}: {
  readonly value: string;
  readonly label?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <div className={styles.command}>
      <code>{value}</code>
      <Button
        type="button"
        onClick={copy}
        aria-label={label}
        variant="secondary"
        size="sm"
        className={styles.copyButton}
      >
        {status === 'copied' ? 'Copied' : status === 'failed' ? 'Unavailable' : 'Copy'}
      </Button>
      <span className={styles.srOnly} role="status" aria-live="polite">
        {status === 'copied'
          ? 'Command copied.'
          : status === 'failed'
            ? 'Clipboard access is unavailable.'
            : ''}
      </span>
    </div>
  );
}
