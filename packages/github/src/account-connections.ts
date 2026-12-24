import { randomUUID } from 'node:crypto';

import { GitHubIntegrationError } from './errors.js';
import type {
  GitHubAppClient,
  GitHubInstallation,
  GitHubRepositorySummary,
  InstallationLifecycleEvent,
  WebhookEventPort,
} from './ports.js';

export type GitHubAccountType = 'User' | 'Organization';
export type GitHubAccountConnectionStatus = 'active' | 'suspended' | 'revoked' | 'disconnected';

export interface GitHubAccountConnection {
  readonly id: string;
  readonly organizationId: string;
  readonly githubAccountId: string;
  readonly accountType: GitHubAccountType;
  readonly accountLogin: string;
  readonly installationId: number;
  readonly status: GitHubAccountConnectionStatus;
  readonly connectedAt: string;
  readonly updatedAt: string;
  readonly disconnectedAt?: string;
}

export interface GitHubAccountConnectionStore {
  findByOrganizationId(organizationId: string): Promise<GitHubAccountConnection | undefined>;
  findByInstallationId(installationId: number): Promise<readonly GitHubAccountConnection[]>;
  save(connection: GitHubAccountConnection): Promise<void>;
  /** Persist a lifecycle fan-out atomically across every affected organization. */
  saveMany(connections: readonly GitHubAccountConnection[]): Promise<void>;
}

export interface ConnectGitHubAccountInput {
  readonly organizationId: string;
  readonly installationId: number;
  /** Account identity returned by the verified GitHub App installation callback. */
  readonly expectedAccountId: string;
  readonly expectedAccountType: GitHubAccountType;
}

export interface GitHubAccountConnectionServiceOptions {
  readonly appClient: GitHubAppClient;
  readonly store: GitHubAccountConnectionStore;
  readonly now?: () => Date;
  readonly createId?: () => string;
}

function organizationIdOf(value: string): string {
  const id = value.trim();
  if (!id || id.length > 128) {
    throw new GitHubIntegrationError(
      'payload_invalid',
      'A valid Simplify organization ID is required.',
    );
  }
  return id;
}

function verifyInstallation(
  installation: GitHubInstallation,
  accountId: string,
  accountType: GitHubAccountType,
): void {
  if (installation.accountId !== accountId || installation.accountType !== accountType) {
    throw new GitHubIntegrationError(
      'account_mismatch',
      'The GitHub App installation does not match the account approved by the connection flow.',
    );
  }
  if (installation.suspended) {
    throw new GitHubIntegrationError(
      'installation_suspended',
      'The GitHub App installation is suspended.',
    );
  }
}

export class GitHubAccountConnectionService {
  private readonly appClient: GitHubAppClient;
  private readonly store: GitHubAccountConnectionStore;
  private readonly now: () => Date;
  private readonly createId: () => string;

  constructor(options: GitHubAccountConnectionServiceOptions) {
    this.appClient = options.appClient;
    this.store = options.store;
    this.now = options.now ?? (() => new Date());
    this.createId = options.createId ?? randomUUID;
  }

  async connect(input: ConnectGitHubAccountInput): Promise<GitHubAccountConnection> {
    const organizationId = organizationIdOf(input.organizationId);
    if (!Number.isSafeInteger(input.installationId) || input.installationId <= 0) {
      throw new GitHubIntegrationError(
        'payload_invalid',
        'A valid GitHub App installation ID is required.',
      );
    }

    const installation = await this.appClient.getInstallation(input.installationId);
    verifyInstallation(installation, input.expectedAccountId, input.expectedAccountType);
    return this.persistVerifiedInstallation(organizationId, installation);
  }

  /** Connect after the callback installation is fetched directly from GitHub. */
  async connectInstallation(
    organizationInput: string,
    installationId: number,
  ): Promise<GitHubAccountConnection> {
    const organizationId = organizationIdOf(organizationInput);
    if (!Number.isSafeInteger(installationId) || installationId <= 0)
      throw new GitHubIntegrationError(
        'payload_invalid',
        'A valid GitHub App installation ID is required.',
      );
    const installation = await this.appClient.getInstallation(installationId);
    if (installation.suspended)
      throw new GitHubIntegrationError(
        'installation_suspended',
        'The GitHub App installation is suspended.',
      );
    return this.persistVerifiedInstallation(organizationId, installation);
  }

  private async persistVerifiedInstallation(
    organizationId: string,
    installation: GitHubInstallation,
  ): Promise<GitHubAccountConnection> {
    const previous = await this.store.findByOrganizationId(organizationId);
    const sameAccount =
      previous?.githubAccountId === installation.accountId &&
      previous.accountType === installation.accountType;
    const timestamp = this.now().toISOString();
    const connection: GitHubAccountConnection = {
      id: sameAccount ? previous.id : this.createId(),
      organizationId,
      githubAccountId: installation.accountId,
      accountType: installation.accountType,
      accountLogin: installation.account,
      installationId: installation.installationId,
      status: 'active',
      connectedAt: sameAccount ? previous.connectedAt : timestamp,
      updatedAt: timestamp,
    };

    await this.store.save(connection);
    return connection;
  }

  async reconnect(input: ConnectGitHubAccountInput): Promise<GitHubAccountConnection> {
    return this.connect(input);
  }

  async inspect(organizationInput: string): Promise<GitHubAccountConnection> {
    const organizationId = organizationIdOf(organizationInput);
    const previous = await this.store.findByOrganizationId(organizationId);
    if (!previous) {
      throw new GitHubIntegrationError(
        'account_connection_not_found',
        'The organization has no GitHub account connection.',
      );
    }
    if (previous.status === 'disconnected') return previous;

    let status: GitHubAccountConnectionStatus = 'active';
    try {
      const installation = await this.appClient.getInstallation(previous.installationId);
      if (
        installation.accountId !== previous.githubAccountId ||
        installation.accountType !== previous.accountType
      ) {
        status = 'revoked';
      } else if (installation.suspended) {
        status = 'suspended';
      }
    } catch (error) {
      if (error instanceof GitHubIntegrationError && error.code === 'installation_not_found') {
        status = 'revoked';
      } else {
        throw error;
      }
    }

    const updated: GitHubAccountConnection = {
      ...previous,
      status,
      updatedAt: this.now().toISOString(),
    };
    await this.store.save(updated);
    return updated;
  }

  /**
   * Applies signed GitHub installation lifecycle events to every Simplify
   * organization using that installation. Repository-access events are not
   * connection changes; repository discovery always reads the live installation.
   */
  async applyInstallationLifecycleEvent(
    event: InstallationLifecycleEvent,
  ): Promise<readonly GitHubAccountConnection[]> {
    if (event.event !== 'installation' || event.installationId === undefined) return [];

    const connections = await this.store.findByInstallationId(event.installationId);
    const activeConnections = connections.filter(
      (connection) => connection.status !== 'disconnected',
    );
    // Validate the full fan-out before writing any organization so a malformed
    // webhook cannot partially update organizations sharing this installation.
    if (
      activeConnections.some(
        (connection) =>
          (event.accountId && event.accountId !== connection.githubAccountId) ||
          (event.accountType && event.accountType !== connection.accountType),
      )
    ) {
      throw new GitHubIntegrationError(
        'account_mismatch',
        'The installation webhook account does not match the stored organization connection.',
      );
    }
    const updatedConnections: GitHubAccountConnection[] = [];
    const pendingWrites: GitHubAccountConnection[] = [];

    for (const previous of connections) {
      if (previous.status === 'disconnected') {
        updatedConnections.push(previous);
        continue;
      }
      let status = previous.status;
      if (event.action === 'deleted') {
        status = 'revoked';
      } else if (event.action === 'suspend') {
        status = 'suspended';
      } else if (event.action === 'unsuspend') {
        try {
          const installation = await this.appClient.getInstallation(previous.installationId);
          verifyInstallation(installation, previous.githubAccountId, previous.accountType);
          status = 'active';
        } catch (error) {
          if (error instanceof GitHubIntegrationError && error.code === 'installation_not_found') {
            status = 'revoked';
          } else if (
            error instanceof GitHubIntegrationError &&
            error.code === 'installation_suspended'
          ) {
            status = 'suspended';
          } else {
            throw error;
          }
        }
      } else {
        updatedConnections.push(previous);
        continue;
      }

      if (status === previous.status) {
        updatedConnections.push(previous);
        continue;
      }
      const updated: GitHubAccountConnection = {
        ...previous,
        status,
        updatedAt: this.now().toISOString(),
      };
      pendingWrites.push(updated);
      updatedConnections.push(updated);
    }

    if (pendingWrites.length > 0) {
      await this.store.saveMany(pendingWrites);
    }
    return updatedConnections;
  }

  async disconnect(organizationInput: string): Promise<GitHubAccountConnection> {
    const organizationId = organizationIdOf(organizationInput);
    const previous = await this.store.findByOrganizationId(organizationId);
    if (!previous) {
      throw new GitHubIntegrationError(
        'account_connection_not_found',
        'The organization has no GitHub account connection.',
      );
    }
    if (previous.status === 'disconnected') return previous;

    const timestamp = this.now().toISOString();
    const updated: GitHubAccountConnection = {
      ...previous,
      status: 'disconnected',
      updatedAt: timestamp,
      disconnectedAt: timestamp,
    };
    await this.store.save(updated);
    return updated;
  }

  async requireActiveConnection(
    organizationInput: string,
    expectedConnectionId?: string,
  ): Promise<GitHubAccountConnection> {
    const connection = await this.inspect(organizationInput);
    if (expectedConnectionId && connection.id !== expectedConnectionId) {
      throw new GitHubIntegrationError(
        'account_connection_inactive',
        'The selected GitHub account connection is no longer current.',
      );
    }
    if (connection.status !== 'active') {
      throw new GitHubIntegrationError(
        'account_connection_inactive',
        'The organization GitHub account connection is not active.',
      );
    }
    return connection;
  }

  async listRepositories(organizationInput: string): Promise<GitHubRepositorySummary[]> {
    const connection = await this.requireActiveConnection(organizationInput);
    return this.appClient.listInstallationRepositories(connection.installationId);
  }
}

/** In-memory adapter for tests and local development; production must inject a persistent store. */
export class InMemoryGitHubAccountConnectionStore implements GitHubAccountConnectionStore {
  private readonly connections = new Map<string, GitHubAccountConnection>();

  async findByOrganizationId(organizationId: string): Promise<GitHubAccountConnection | undefined> {
    return this.connections.get(organizationId);
  }

  async findByInstallationId(installationId: number): Promise<readonly GitHubAccountConnection[]> {
    return [...this.connections.values()].filter(
      (connection) => connection.installationId === installationId,
    );
  }

  async save(connection: GitHubAccountConnection): Promise<void> {
    this.connections.set(connection.organizationId, connection);
  }

  async saveMany(connections: readonly GitHubAccountConnection[]): Promise<void> {
    // All writes are synchronous within one event-loop turn in this adapter.
    for (const connection of connections) {
      this.connections.set(connection.organizationId, connection);
    }
  }
}

/** Adapts installation webhooks to the organization connection lifecycle service. */
export function createGitHubAccountConnectionEventPort(
  connections: GitHubAccountConnectionService,
): Pick<WebhookEventPort, 'onInstallationLifecycle'> {
  return {
    onInstallationLifecycle: async (event) => {
      await connections.applyInstallationLifecycleEvent(event);
    },
  };
}
