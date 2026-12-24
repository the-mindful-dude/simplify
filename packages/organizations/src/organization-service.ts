import { randomUUID } from 'node:crypto';

import { OrganizationAuthorizationError } from './model.js';
import type { Organization, OrganizationMembership } from './model.js';
import type { OrganizationMembershipSummary, OrganizationStore } from './ports.js';

export interface CreateOrganizationInput {
  readonly userId: string;
  readonly name: string;
  readonly slug?: string;
}

export interface OrganizationServiceOptions {
  readonly store: OrganizationStore;
  readonly now?: () => Date;
  readonly createId?: () => string;
}

function normalizeName(value: string): string {
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 80) {
    throw new OrganizationAuthorizationError(
      'invalid_input',
      'Organization name must contain between 1 and 80 characters.',
    );
  }
  return name;
}

function normalizeSlug(value: string): string {
  const slug = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug || slug.length > 63) {
    throw new OrganizationAuthorizationError(
      'invalid_input',
      'Organization slug must contain between 1 and 63 URL-safe characters.',
    );
  }
  return slug;
}

export class OrganizationService {
  private readonly store: OrganizationStore;
  private readonly now: () => Date;
  private readonly createId: () => string;

  constructor(options: OrganizationServiceOptions) {
    this.store = options.store;
    this.now = options.now ?? (() => new Date());
    this.createId = options.createId ?? randomUUID;
  }

  async listForUser(userIdInput: string): Promise<readonly OrganizationMembershipSummary[]> {
    const userId = userIdInput.trim();
    if (!userId || userId.length > 128) {
      throw new OrganizationAuthorizationError('invalid_input', 'A valid user ID is required.');
    }
    return this.store.transaction((transaction) => transaction.listOrganizationsForUser(userId));
  }

  async create(
    input: CreateOrganizationInput,
  ): Promise<{ readonly organization: Organization; readonly membership: OrganizationMembership }> {
    const userId = input.userId.trim();
    if (!userId || userId.length > 128) {
      throw new OrganizationAuthorizationError(
        'invalid_input',
        'A valid creator user ID is required.',
      );
    }

    const name = normalizeName(input.name);
    const slug = normalizeSlug(input.slug ?? name);
    const timestamp = this.now().toISOString();
    const organization: Organization = {
      id: this.createId(),
      name,
      slug,
      createdByUserId: userId,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const membership: OrganizationMembership = {
      id: this.createId(),
      organizationId: organization.id,
      userId,
      role: 'owner',
      status: 'active',
      createdAt: timestamp,
      updatedAt: timestamp,
      acceptedAt: timestamp,
    };

    return this.store.transaction(async (transaction) => {
      const created = await transaction.createOrganization(organization);
      if (!created) {
        throw new OrganizationAuthorizationError(
          'organization_slug_taken',
          'An organization with this slug already exists.',
        );
      }
      await transaction.saveMembership(membership);
      await transaction.appendAuditEvent({
        id: this.createId(),
        organizationId: organization.id,
        actorUserId: userId,
        subjectUserId: userId,
        action: 'organization.created',
        occurredAt: timestamp,
        metadata: { slug, name },
      });
      return { organization, membership };
    });
  }
}
