import { GitHubIntegrationError } from './errors.js';
import type { GitHubAppClient } from './ports.js';
import type { GitHubAccountConnectionService } from './account-connections.js';

export interface PublicationSourceSelection {
  readonly organizationId: string;
  readonly accountConnectionId: string;
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
  readonly ref: string;
  readonly manifestPaths: readonly string[];
  readonly actorId: string;
}

export interface PublicationSourceSnapshot {
  readonly organizationId: string;
  readonly accountConnectionId: string;
  readonly githubAccountId: string;
  readonly accountType: 'User' | 'Organization';
  readonly accountLogin: string;
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
  readonly url: string;
  readonly requestedRef: string;
  readonly commitSha: string;
  readonly manifestPaths: readonly string[];
  readonly actorId: string;
  readonly capturedAt: string;
}

export interface PublicationManifestFile {
  readonly path: string;
  readonly content: string;
}

export interface GitHubPublicationSourceServiceOptions {
  readonly appClient: GitHubAppClient;
  readonly connections: GitHubAccountConnectionService;
  readonly now?: () => Date;
}

const shaPattern = /^[0-9a-f]{40,64}$/i;

function validatePaths(paths: readonly string[]): readonly string[] {
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 100) {
    throw new GitHubIntegrationError('manifest_path_invalid', 'A publication must declare 1 to 100 manifest paths.');
  }
  const normalized = paths.map((path) => {
    if (
      typeof path !== 'string' || path.length === 0 || path.length > 512 ||
      path.startsWith('/') || path.includes('\\') || /[\u0000-\u001f]/.test(path) ||
      path.split('/').some((part) => part === '' || part === '.' || part === '..') ||
      !path.endsWith('.json') || path.includes('*')
    ) {
      throw new GitHubIntegrationError('manifest_path_invalid', 'Manifest paths must be explicit relative JSON paths without traversal or glob patterns.');
    }
    return path;
  });
  if (new Set(normalized).size !== normalized.length) {
    throw new GitHubIntegrationError('manifest_path_invalid', 'Manifest paths must be unique.');
  }
  return normalized;
}

function validateRef(ref: string): string {
  const value = ref.trim();
  if (!value || value.length > 255 || value.startsWith('-') || /[\u0000-\u001f]/.test(value)) {
    throw new GitHubIntegrationError('repository_ref_not_found', 'A valid branch, tag or commit ref is required.');
  }
  return value;
}

export class GitHubPublicationSourceService {
  private readonly appClient: GitHubAppClient;
  private readonly connections: GitHubAccountConnectionService;
  private readonly now: () => Date;

  constructor(options: GitHubPublicationSourceServiceOptions) {
    this.appClient = options.appClient;
    this.connections = options.connections;
    this.now = options.now ?? (() => new Date());
  }

  async resolve(selection: PublicationSourceSelection): Promise<PublicationSourceSnapshot> {
    const connection = await this.connections.requireActiveConnection(
      selection.organizationId,
      selection.accountConnectionId,
    );
    const owner = selection.owner.trim();
    const name = selection.name.trim();
    const actorId = selection.actorId.trim();
    if (!owner || !name || !actorId) {
      throw new GitHubIntegrationError('payload_invalid', 'Repository owner, name and publishing actor are required.');
    }
    const repository = await this.appClient.getRepository(connection.installationId, owner, name);
    if (repository.repositoryId !== selection.repositoryId) {
      throw new GitHubIntegrationError('repository_not_found', 'The selected repository identity changed; refresh repository discovery.');
    }
    const requestedRef = validateRef(selection.ref);
    const commitSha = await this.appClient.getCommitSha(
      connection.installationId,
      repository.owner,
      repository.name,
      requestedRef,
    );
    if (!shaPattern.test(commitSha)) {
      throw new GitHubIntegrationError('repository_ref_not_found', 'GitHub did not return a valid immutable commit SHA.');
    }
    return {
      organizationId: connection.organizationId,
      accountConnectionId: connection.id,
      githubAccountId: connection.githubAccountId,
      accountType: connection.accountType,
      accountLogin: connection.accountLogin,
      repositoryId: repository.repositoryId,
      owner: repository.owner,
      name: repository.name,
      url: repository.url,
      requestedRef,
      commitSha: commitSha.toLowerCase(),
      manifestPaths: validatePaths(selection.manifestPaths),
      actorId,
      capturedAt: this.now().toISOString(),
    };
  }

  /** Reads only the explicit manifest paths captured above, pinned to the immutable commit. */
  async readManifests(snapshot: PublicationSourceSnapshot): Promise<PublicationManifestFile[]> {
    const connection = await this.connections.requireActiveConnection(
      snapshot.organizationId,
      snapshot.accountConnectionId,
    );
    if (!shaPattern.test(snapshot.commitSha)) {
      throw new GitHubIntegrationError('repository_ref_not_found', 'The publication snapshot has an invalid commit SHA.');
    }
    const paths = validatePaths(snapshot.manifestPaths);
    return Promise.all(paths.map(async (path) => ({
      path,
      content: await this.appClient.getRepositoryFile(
        connection.installationId,
        snapshot.owner,
        snapshot.name,
        path,
        snapshot.commitSha,
      ),
    })));
  }
}
