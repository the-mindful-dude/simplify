'use client';

import {
  Button,
  Card,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  InputField,
  Stack,
  Text,
} from '@simplify-dev/ui';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import {
  OrganizationMembersPanel,
  PendingOrganizationInvitations,
} from './organization-members-panel';
import { GitHubIntegrationPanel } from './github-integration-panel';
import styles from '../styles/studio.module.css';

interface OrganizationEntry {
  readonly organization: {
    readonly id: string;
    readonly name: string;
    readonly slug: string;
    readonly createdAt: string;
  };
  readonly membership: {
    readonly role: 'owner' | 'admin' | 'publisher' | 'maintainer' | 'member';
    readonly status: string;
  };
}

function messageFor(error: string): string {
  switch (error) {
    case 'organization_slug_taken':
      return 'That organization address is already in use. Choose another name or slug.';
    case 'invalid_organization':
    case 'invalid_input':
      return 'Enter a valid organization name and try again.';
    case 'authentication_required':
      return 'Your session has expired. Sign in again.';
    default:
      return 'Organizations could not be loaded. Try again.';
  }
}

export function OrganizationOverview() {
  const [organizations, setOrganizations] = useState<readonly OrganizationEntry[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/organizations', { cache: 'no-store' });
      const payload = (await response.json()) as {
        organizations?: readonly OrganizationEntry[];
        error?: string;
      };
      if (!response.ok || !payload.organizations) throw new Error(payload.error ?? 'load_failed');
      setOrganizations(payload.organizations);
    } catch (cause) {
      setError(messageFor(cause instanceof Error ? cause.message : 'load_failed'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrganizations();
  }, [loadOrganizations]);

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, ...(slug.trim() ? { slug } : {}) }),
      });
      const payload = (await response.json()) as {
        organization?: OrganizationEntry['organization'];
        error?: string;
      };
      if (!response.ok || !payload.organization) throw new Error(payload.error ?? 'create_failed');
      setName('');
      setSlug('');
      setNotice(`${payload.organization.name} is ready. You are its owner.`);
      await loadOrganizations();
    } catch (cause) {
      setError(messageFor(cause instanceof Error ? cause.message : 'create_failed'));
    } finally {
      setCreating(false);
    }
  }

  return (
    <section className={styles.organizations} aria-labelledby="organizations-heading">
      <Stack gap="2">
        <Text as="h2" variant="lead" weight="semibold" id="organizations-heading">
          Organizations
        </Text>
        <Text as="p" tone="muted">
          Organizations own your assets, GitHub integrations and publications. Your membership
          determines what you can manage.
        </Text>
      </Stack>

      <PendingOrganizationInvitations onAccepted={() => void loadOrganizations()} />
      {loading ? <p className={styles.status}>Loading your organizations…</p> : null}
      {!loading && organizations.length === 0 ? (
        <Card variant="default" className={styles.identity}>
          <Stack gap="2">
            <Text as="p" weight="medium">
              You are not part of an organization yet.
            </Text>
            <Text as="p" tone="muted">
              Create one to establish an ownership boundary for your assets and publishing work.
            </Text>
          </Stack>
        </Card>
      ) : null}
      {organizations.length > 0 ? (
        <div className={styles.organizationGrid}>
          {organizations.map(({ organization, membership }) => (
            <article className={styles.organizationCard} key={organization.id}>
              <Text as="p" weight="semibold">
                {organization.name}
              </Text>
              <div className={styles.organizationMeta}>
                <span>@{organization.slug}</span>
                <span aria-hidden="true">·</span>
                <span>{membership.role}</span>
              </div>
              <GitHubIntegrationPanel organizationId={organization.id} />
              <Collapsible className={styles.membersDetails}>
                <CollapsibleTrigger className={styles.membersDisclosureTrigger}>
                  Manage members
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <OrganizationMembersPanel
                    organizationId={organization.id}
                    currentRole={membership.role}
                    onMembershipChanged={() => void loadOrganizations()}
                  />
                </CollapsibleContent>
              </Collapsible>
            </article>
          ))}
        </div>
      ) : null}

      <form className={styles.createForm} onSubmit={createOrganization}>
        <InputField
          className={styles.formField}
          label="Organization name"
          autoComplete="organization"
          maxLength={80}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Acme Engineering"
        />
        <InputField
          className={styles.formField}
          label="Slug (optional)"
          autoComplete="off"
          maxLength={63}
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          placeholder="acme-engineering"
        />
        <Button type="submit" loading={creating} disabled={!name.trim() || creating}>
          Create organization
        </Button>
      </form>

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className={styles.status} role="status">
          {notice}
        </p>
      ) : null}
      {!loading && organizations.length > 0 ? (
        <Button variant="ghost" size="sm" onClick={() => void loadOrganizations()}>
          Refresh organizations
        </Button>
      ) : null}
    </section>
  );
}
