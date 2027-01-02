import 'server-only';

import {
  createGitHubAppClient,
  GitHubAccountConnectionService,
  GitHubInstallationStateService,
  loadGitHubAppConfig,
} from '@simplify-dev/github';
import {
  createGitHubAccountConnectionStore,
  createGitHubInstallationStateStore,
} from '@simplify-dev/server-persistence/server';

export function githubAccountConnectionService() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  return new GitHubAccountConnectionService({
    appClient: createGitHubAppClient(loadGitHubAppConfig()),
    store: createGitHubAccountConnectionStore(process.env.DATABASE_URL),
  });
}

export function githubInstallationStateService() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  return new GitHubInstallationStateService({
    store: createGitHubInstallationStateStore(process.env.DATABASE_URL),
  });
}
