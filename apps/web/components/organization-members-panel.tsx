'use client';

import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  InputField,
  Select,
  Text,
} from '@simplify-dev/ui';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import styles from '../styles/studio.module.css';

type Role = 'owner' | 'admin' | 'publisher' | 'maintainer' | 'member';
interface MemberEntry {
  readonly membership: { readonly userId: string; readonly role: Role; readonly status: string };
  readonly user: {
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly emailVerified: boolean;
  };
}
interface InvitationEntry {
  readonly organization: { readonly id: string; readonly name: string; readonly slug: string };
  readonly membership: { readonly role: Role };
}

function errorMessage(code: string): string {
  switch (code) {
    case 'permission_denied':
      return 'Your organization role does not allow this action.';
    case 'last_owner':
      return 'An organization must always have at least one active owner.';
    case 'member_already_exists':
      return 'This user already has a membership or pending invitation.';
    case 'invitee_not_found':
      return 'No verified Simplify account was found for that email address.';
    case 'authentication_required':
      return 'Your session has expired. Sign in again.';
    default:
      return 'The organization request could not be completed.';
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: 'no-store' });
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? 'request_failed');
  return payload;
}

export function OrganizationMembersPanel({
  organizationId,
  currentRole,
  onMembershipChanged,
}: {
  readonly organizationId: string;
  readonly currentRole: Role;
  readonly onMembershipChanged?: () => void;
}) {
  const [members, setMembers] = useState<readonly MemberEntry[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('member');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await requestJson<{ members: readonly MemberEntry[] }>(
        `/api/organizations/${encodeURIComponent(organizationId)}/members`,
      );
      setMembers(result.members);
    } catch (cause) {
      setError(errorMessage(cause instanceof Error ? cause.message : 'load_failed'));
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy('invite');
    setError(null);
    setNotice(null);
    try {
      await requestJson(`/api/organizations/${encodeURIComponent(organizationId)}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      });
      setEmail('');
      setNotice(`Invitation created for ${email.trim()}.`);
      await load();
      onAccepted?.();
    } catch (cause) {
      setError(errorMessage(cause instanceof Error ? cause.message : 'invite_failed'));
    } finally {
      setBusy(null);
    }
  }

  async function changeRole(userId: string, nextRole: Role) {
    setBusy(userId);
    setError(null);
    setNotice(null);
    try {
      await requestJson(
        `/api/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: nextRole }),
        },
      );
      setNotice('Member role updated.');
      await load();
      onMembershipChanged?.();
    } catch (cause) {
      setError(errorMessage(cause instanceof Error ? cause.message : 'role_update_failed'));
    } finally {
      setBusy(null);
    }
  }

  async function remove(userId: string) {
    if (!window.confirm('Remove this member from the organization?')) return;
    setBusy(userId);
    setError(null);
    setNotice(null);
    try {
      await requestJson(
        `/api/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}`,
        { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: '{}' },
      );
      setNotice('Member removed. Their access has been revoked.');
      await load();
      onMembershipChanged?.();
    } catch (cause) {
      setError(errorMessage(cause instanceof Error ? cause.message : 'remove_failed'));
    } finally {
      setBusy(null);
    }
  }

  const canInvite = currentRole === 'owner' || currentRole === 'admin';
  const canManageRoles = currentRole === 'owner';

  return (
    <section className={styles.membersPanel} aria-label="Organization members">
      <div className={styles.membersHeading}>
        <Text as="h3" weight="semibold">
          Members
        </Text>
        <Button size="sm" variant="ghost" onClick={() => void load()} disabled={loading}>
          Refresh
        </Button>
      </div>
      {loading ? <p className={styles.status}>Loading members…</p> : null}
      {!loading && members.length === 0 ? <p className={styles.status}>No members found.</p> : null}
      {members.map(({ membership, user }) => (
        <div className={styles.memberRow} key={user.id}>
          <div className={styles.memberIdentity}>
            <span className={styles.memberName}>{user.name}</span>
            <span className={styles.memberEmail}>{user.email}</span>
            {membership.status === 'pending' ? (
              <span className={styles.pendingLabel}>Invitation pending</span>
            ) : null}
          </div>
          <span className={styles.memberRole}>{membership.role}</span>
          {canManageRoles && membership.status === 'active' ? (
            <label className={styles.visuallyCompactLabel}>
              <span className={styles.srOnly}>Role for {user.name}</span>
              <Select
                value={membership.role}
                onValueChange={(value) => void changeRole(user.id, value as Role)}
                disabled={busy === user.id}
              >
                <Select.Trigger aria-label={`Role for ${user.name}`}>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  {(['owner', 'admin', 'publisher', 'maintainer', 'member'] as const).map(
                    (value) => (
                      <Select.Item value={value} key={value}>
                        {value}
                      </Select.Item>
                    ),
                  )}
                </Select.Content>
              </Select>
            </label>
          ) : null}
          {currentRole === 'owner' ||
          (currentRole === 'admin' &&
            membership.role !== 'owner' &&
            membership.role !== 'admin') ? (
            <Button
              size="sm"
              variant="destructive"
              disabled={busy === user.id}
              onClick={() => void remove(user.id)}
            >
              Remove
            </Button>
          ) : null}
        </div>
      ))}
      {canInvite ? (
        <form className={styles.inviteForm} onSubmit={invite}>
          <InputField
            label="Invite an existing Simplify user"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="teammate@example.com"
          />
          <div className={styles.visuallyCompactLabel}>
            <span>Invitation role</span>
            <Select value={role} onValueChange={(value) => setRole(value as Role)}>
              <Select.Trigger aria-label="Invitation role">
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                {(currentRole === 'owner'
                  ? ['owner', 'admin', 'publisher', 'maintainer', 'member']
                  : ['publisher', 'maintainer', 'member']
                ).map((value) => (
                  <Select.Item value={value} key={value}>
                    {value}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
          <Button
            type="submit"
            size="sm"
            loading={busy === 'invite'}
            disabled={!email.trim() || busy !== null}
          >
            Invite member
          </Button>
        </form>
      ) : null}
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
    </section>
  );
}

export function PendingOrganizationInvitations({
  onAccepted,
}: {
  readonly onAccepted?: () => void;
}) {
  const [invitations, setInvitations] = useState<readonly InvitationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await requestJson<{ invitations: readonly InvitationEntry[] }>(
        '/api/organizations/invitations',
      );
      setInvitations(result.invitations);
    } catch (cause) {
      setError(errorMessage(cause instanceof Error ? cause.message : 'load_failed'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function accept(organizationId: string) {
    setBusy(organizationId);
    setError(null);
    try {
      await requestJson(
        `/api/organizations/${encodeURIComponent(organizationId)}/invitations/accept`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
      );
      await load();
    } catch (cause) {
      setError(errorMessage(cause instanceof Error ? cause.message : 'accept_failed'));
    } finally {
      setBusy(null);
    }
  }

  if (loading || invitations.length === 0) {
    return error ? (
      <p className={styles.error} role="alert">
        {error}
      </p>
    ) : null;
  }

  return (
    <section className={styles.invitationPanel} aria-labelledby="pending-invitations-heading">
      <Text as="h2" variant="lead" weight="semibold" id="pending-invitations-heading">
        Invitations
      </Text>
      {invitations.map(({ organization, membership }) => (
        <div className={styles.invitationRow} key={organization.id}>
          <div className={styles.memberIdentity}>
            <span className={styles.memberName}>{organization.name}</span>
            <span className={styles.memberEmail}>Invited as {membership.role}</span>
          </div>
          <Button
            size="sm"
            loading={busy === organization.id}
            disabled={busy !== null}
            onClick={() => void accept(organization.id)}
          >
            Accept invitation
          </Button>
        </div>
      ))}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
