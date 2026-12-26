import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

import {
  createGitHubAccountConnectionEventPort,
  createGitHubAppClient,
  GitHubInstallationStateService,
  GitHubAccountConnectionService,
  GitHubPublicationSourceService,
  loadGitHubAppConfig,
} from '@simplify-dev/github';
import {
  closeServerPersistence,
  createGitHubAccountConnectionStore,
  createGitHubInstallationStateStore,
  createPublicationStore,
} from '@simplify-dev/server-persistence/server';
import type { WebhookEventPort } from '@simplify-dev/github';

import { createRequestHandler } from './app.js';
import { PublicationWorkflowService } from './publication-workflow.js';

const githubAppConfigKeys = [
  'GITHUB_APP_ID',
  'GITHUB_APP_PRIVATE_KEY',
  'GITHUB_APP_CLIENT_ID',
  'GITHUB_APP_CLIENT_SECRET',
  'GITHUB_APP_WEBHOOK_SECRET',
  'GITHUB_APP_SLUG',
] as const;

/**
 * Builds the production installation lifecycle adapter.
 *
 * Local development may run without the GitHub App or PostgreSQL configured;
 * production must not silently accept installation events without persisting
 * their organization-wide connection state changes.
 */
export function createGitHubAccountConnectionService(
  env: NodeJS.ProcessEnv = process.env,
): GitHubAccountConnectionService | undefined {
  const hasDatabase = Boolean(env.DATABASE_URL?.trim());
  const missingAppConfig = githubAppConfigKeys.filter((key) => !env[key]?.trim());

  if (!hasDatabase || missingAppConfig.length > 0) {
    if (env.NODE_ENV === 'production') {
      if (!hasDatabase) {
        throw new Error(
          'DATABASE_URL is required for durable GitHub installation lifecycle processing.',
        );
      }
      throw new Error(
        `GitHub App configuration is required in production; missing: ${missingAppConfig.join(', ')}.`,
      );
    }
    return undefined;
  }

  const appClient = createGitHubAppClient(loadGitHubAppConfig(env));
  return new GitHubAccountConnectionService({
    appClient,
    store: createGitHubAccountConnectionStore(env.DATABASE_URL),
  });
}

/**
 * Builds the webhook lifecycle adapter from the same durable connection
 * service used by authenticated GitHub integration HTTP routes.
 */
export function createGitHubWebhookEventHandlers(
  env: NodeJS.ProcessEnv = process.env,
): WebhookEventPort | undefined {
  const connections = createGitHubAccountConnectionService(env);
  return connections ? createGitHubAccountConnectionEventPort(connections) : undefined;
}

export function startServer(env: NodeJS.ProcessEnv = process.env) {
  const githubAccountService = createGitHubAccountConnectionService(env);
  const installationStateService = env.DATABASE_URL
    ? new GitHubInstallationStateService({
        store: createGitHubInstallationStateStore(env.DATABASE_URL),
      })
    : undefined;
  const eventHandlers = githubAccountService
    ? createGitHubAccountConnectionEventPort(githubAccountService)
    : undefined;
  const publicationStore = env.DATABASE_URL
    ? createPublicationStore(env.DATABASE_URL)
    : undefined;
  const publicationWorkflow =
    githubAccountService && publicationStore
      ? new PublicationWorkflowService({
          source: new GitHubPublicationSourceService({
            appClient: createGitHubAppClient(loadGitHubAppConfig(env)),
            connections: githubAccountService,
          }),
          store: publicationStore,
        })
      : undefined;
  const requestHandler = createRequestHandler({
    env,
    ...(eventHandlers ? { eventHandlers } : {}),
    ...(githubAccountService ? { githubAccountService } : {}),
    ...(installationStateService ? { installationStateService } : {}),
    ...(publicationWorkflow ? { publicationWorkflow } : {}),
    ...(publicationStore ? { publicationStore } : {}),
  });
  const server = createServer((request, response) => {
    void requestHandler(request, response);
  });

  const port = Number(env.PORT || 3002);
  const hostname = env.HOSTNAME ?? '0.0.0.0';

  server.listen(port, hostname, () => {
    console.log(`registry-api listening on ${hostname}:${port}`);
  });

  server.on('close', () => {
    void closeServerPersistence().catch((error: unknown) => {
      console.error('registry-api database shutdown error', error);
    });
  });

  server.on('error', (error: unknown) => {
    console.error('registry-api server error', error);
    process.exit(1);
  });

  const shutdown = () => {
    if (!server.listening) return;
    server.close((error) => {
      if (error) {
        console.error('registry-api shutdown error', error);
        process.exitCode = 1;
      }
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
