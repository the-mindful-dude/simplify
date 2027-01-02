import type {
  RepositorySourceProvider,
  SourceRepositoryIdentity,
  SourceRepositoryRevision,
} from '@simplify-dev/schemas';
import { GitHubIntegrationError } from './errors.js';
import type { GitHubAppClient } from './ports.js';

export interface GitHubRepositorySourceContext {
  readonly installationId: number;
}

type ResolveRevisionInput = {
  readonly context: GitHubRepositorySourceContext;
  readonly repository: {
    readonly repositoryId: string;
    readonly owner: string;
    readonly name: string;
  };
  readonly ref: string;
};

type VerifyRepositoryInput = {
  readonly context: GitHubRepositorySourceContext;
  readonly repository: SourceRepositoryIdentity;
};

type ReadFileInput = {
  readonly context: GitHubRepositorySourceContext;
  readonly repository: SourceRepositoryIdentity;
  readonly commitSha: string;
  readonly path: string;
};

const commitShaPattern = /^[0-9a-f]{40,64}$/i;

function assertInstallationId(value: number): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new GitHubIntegrationError(
      'payload_invalid',
      'A valid GitHub App installation context is required.',
    );
  }
}

function assertCommitSha(value: string): void {
  if (!commitShaPattern.test(value)) {
    throw new GitHubIntegrationError(
      'repository_ref_not_found',
      'A valid immutable commit SHA is required for repository reads.',
    );
  }
}

function assertSourcePath(value: string): void {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > 512 ||
    value.startsWith('/') ||
    value.includes('\\') ||
    value.includes('\0') ||
    value.split('/').some((part) => part === '' || part === '.' || part === '..') ||
    /^[A-Za-z]:/.test(value)
  ) {
    throw new GitHubIntegrationError(
      'manifest_path_invalid',
      'Repository source paths must be safe, explicit relative paths.',
    );
  }
}

/** Creates the GitHub App adapter for the provider-neutral immutable source contract. */
export function createGitHubRepositorySourceProvider(options: {
  readonly appClient: GitHubAppClient;
}): RepositorySourceProvider<GitHubRepositorySourceContext> {
  const { appClient } = options;

  return {
    async resolveRevision(input: ResolveRevisionInput): Promise<SourceRepositoryRevision> {
      assertInstallationId(input.context.installationId);
      if (
        !input.repository.repositoryId.trim() ||
        !input.repository.owner.trim() ||
        !input.repository.name.trim() ||
        !input.ref.trim() ||
        input.ref.length > 255
      ) {
        throw new GitHubIntegrationError(
          'payload_invalid',
          'Repository identity and a valid ref are required.',
        );
      }

      const repository = await appClient.getRepository(
        input.context.installationId,
        input.repository.owner,
        input.repository.name,
      );
      if (repository.repositoryId !== input.repository.repositoryId) {
        throw new GitHubIntegrationError(
          'repository_not_found',
          'The selected repository identity changed; refresh repository discovery.',
        );
      }

      const commitSha = await appClient.getCommitSha(
        input.context.installationId,
        repository.owner,
        repository.name,
        input.ref,
      );
      assertCommitSha(commitSha);

      return {
        repository: {
          repositoryId: repository.repositoryId,
          owner: repository.owner,
          name: repository.name,
          url: repository.url,
        },
        requestedRef: input.ref,
        commitSha: commitSha.toLowerCase(),
      };
    },

    async verifyRepository(input: VerifyRepositoryInput): Promise<void> {
      assertInstallationId(input.context.installationId);

      const repository = await appClient.getRepository(
        input.context.installationId,
        input.repository.owner,
        input.repository.name,
      );
      if (repository.repositoryId !== input.repository.repositoryId) {
        throw new GitHubIntegrationError(
          'repository_not_found',
          'The source repository no longer matches the captured publication identity.',
        );
      }
    },

    async readFile(input: ReadFileInput): Promise<string> {
      assertInstallationId(input.context.installationId);
      assertCommitSha(input.commitSha);
      assertSourcePath(input.path);

      return appClient.getRepositoryFile(
        input.context.installationId,
        input.repository.owner,
        input.repository.name,
        input.path,
        input.commitSha.toLowerCase(),
      );
    },
  };
}
