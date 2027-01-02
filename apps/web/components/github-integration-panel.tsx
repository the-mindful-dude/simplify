'use client';

import { Button, Text } from '@simplify-dev/ui';
import { useCallback, useEffect, useState } from 'react';

import styles from '../styles/studio.module.css';

type Connection = {
  readonly accountLogin: string;
  readonly accountType: 'User' | 'Organization';
  readonly status: 'active' | 'suspended' | 'revoked' | 'disconnected';
};
type Repository = {
  readonly fullName: string;
  readonly url: string;
  readonly defaultBranch: string;
  readonly visibility: string;
};
type PanelState = 'loading' | 'unconnected' | 'connected' | 'error';

function statusLabel(status: Connection['status']): string {
  switch (status) {
    case 'active': return 'Connected';
    case 'suspended': return 'Installation suspended';
    case 'revoked': return 'Installation access revoked';
    case 'disconnected': return 'Disconnected';
  }
}

export function GitHubIntegrationPanel({ organizationId }: { readonly organizationId: string }) {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [repositories, setRepositories] = useState<readonly Repository[]>([]);
  const [state, setState] = useState<PanelState>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const base = `/api/organizations/${encodeURIComponent(organizationId)}/github`;

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const response = await fetch(base, { cache: 'no-store' });
      if (response.status === 404) {
        setConnection(null);
        setRepositories([]);
        setState('unconnected');
        return;
      }
      const payload = (await response.json()) as { connection?: Connection; error?: string };
      if (!response.ok || !payload.connection) throw new Error(payload.error ?? 'connection_load_failed');
      setConnection(payload.connection);
      if (payload.connection.status === 'active') {
        const repositoryResponse = await fetch(`${base}/repositories`, { cache: 'no-store' });
        const repositoryPayload = (await repositoryResponse.json()) as {
          repositories?: readonly Repository[];
          error?: string;
        };
        if (!repositoryResponse.ok || !repositoryPayload.repositories) {
          throw new Error(repositoryPayload.error ?? 'repository_load_failed');
        }
        setRepositories(repositoryPayload.repositories);
      } else {
        setRepositories([]);
      }
      setState('connected');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'github_load_failed');
      setState('error');
    }
  }, [base]);

  useEffect(() => { void load(); }, [load]);

  async function connect() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const payload = (await response.json()) as { installUrl?: string; error?: string };
      if (!response.ok || !payload.installUrl) throw new Error(payload.error ?? 'installation_start_failed');
      window.location.assign(payload.installUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'installation_start_failed');
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!window.confirm('Disconnect this GitHub installation from the organization?')) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(base, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'disconnect_failed');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'disconnect_failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.githubPanel} aria-label="GitHub integration">
      <div className={styles.githubHeading}>
        <Text as="h3" weight="semibold">GitHub</Text>
        {state === 'loading' ? <span className={styles.githubStatus}>Checking connection…</span> : null}
        {connection ? <span className={styles.githubStatus}>{statusLabel(connection.status)}</span> : null}
      </div>
      {state === 'unconnected' ? (
        <>
          <Text as="p" tone="muted">Connect a GitHub account to discover repositories and publish organization assets.</Text>
          <div className={styles.githubActions}>
            <Button size="sm" onClick={() => void connect()} loading={busy}>Connect GitHub</Button>
          </div>
        </>
      ) : null}
      {connection ? (
        <>
          <Text as="p" tone="muted">
            {connection.accountType} account · @{connection.accountLogin}
          </Text>
          {connection.status === 'active' ? (
            <div className={styles.githubRepositories}>
              <Text as="p" weight="medium">Accessible repositories ({repositories.length})</Text>
              {repositories.slice(0, 6).map((repository) => (
                <div className={styles.githubRepository} key={repository.fullName}>
                  <a href={repository.url} target="_blank" rel="noreferrer">{repository.fullName}</a>
                  <span className={styles.githubStatus}>{repository.visibility} · {repository.defaultBranch}</span>
                </div>
              ))}
              {repositories.length > 6 ? <Text as="p" tone="muted">And {repositories.length - 6} more repositories.</Text> : null}
              {repositories.length === 0 ? <Text as="p" tone="muted">No repositories are currently accessible to this installation.</Text> : null}
            </div>
          ) : (
            <Text as="p" tone="muted">Reconnect the GitHub App to restore repository access.</Text>
          )}
          <div className={styles.githubActions}>
            <Button size="sm" variant="secondary" onClick={() => void connect()} loading={busy}>Reconnect</Button>
            <Button size="sm" variant="ghost" onClick={() => void disconnect()} disabled={busy}>Disconnect</Button>
            <Button size="sm" variant="ghost" onClick={() => void load()} disabled={busy}>Refresh</Button>
          </div>
        </>
      ) : null}
      {state === 'error' ? (
        <div>
          <p className={styles.githubError}>GitHub integration could not be loaded.</p>
          <Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>
        </div>
      ) : null}
      {error ? <p className={styles.githubError} role="alert">{error}</p> : null}
    </section>
  );
}
