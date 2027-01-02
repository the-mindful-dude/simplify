import { GitHubIntegrationError } from '@simplify-dev/github';

import {
  authenticatedUserId,
  organizationErrorResponse,
  organizationMembershipService,
  privateOrganizationHeaders,
  trustedMutation,
} from '../../../../../lib/organization-api';
import {
  githubAccountConnectionService,
  githubInstallationStateService,
} from '../../../../../lib/github-account-api';
import { buildGitHubAppInstallationUrl, loadGitHubAppConfig } from '@simplify-dev/github';

export const dynamic = 'force-dynamic';

type RouteContext = { readonly params: Promise<{ readonly organizationId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const userId = await authenticatedUserId(request);
    if (!userId) {
      return Response.json({ error: 'authentication_required' }, { status: 401, headers: privateOrganizationHeaders });
    }
    const { organizationId } = await context.params;
    await organizationMembershipService().require({ organizationId, userId }, 'github.account.read');
    const connection = await githubAccountConnectionService().inspect(organizationId);
    return Response.json({ connection }, { headers: privateOrganizationHeaders });
  } catch (error) {
    if (error instanceof GitHubIntegrationError && error.code === 'account_connection_not_found') {
      return Response.json({ error: error.code }, { status: 404, headers: privateOrganizationHeaders });
    }
    return organizationErrorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const rejected = trustedMutation(request);
  if (rejected) return rejected;

  try {
    const userId = await authenticatedUserId(request);
    if (!userId) {
      return Response.json({ error: 'authentication_required' }, { status: 401, headers: privateOrganizationHeaders });
    }
    const { organizationId } = await context.params;
    await organizationMembershipService().require({ organizationId, userId }, 'github.account.connect');
    const config = loadGitHubAppConfig();
    if (!config.appSlug) throw new Error('GITHUB_APP_SLUG is required.');
    const state = await githubInstallationStateService().create({ organizationId, userId });
    const installUrl = buildGitHubAppInstallationUrl(config.appSlug, state);
    return Response.json({ installUrl }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const rejected = trustedMutation(request);
  if (rejected) return rejected;

  try {
    const userId = await authenticatedUserId(request);
    if (!userId) {
      return Response.json({ error: 'authentication_required' }, { status: 401, headers: privateOrganizationHeaders });
    }
    const { organizationId } = await context.params;
    await organizationMembershipService().require({ organizationId, userId }, 'github.account.disconnect');
    const connection = await githubAccountConnectionService().disconnect(organizationId);
    return Response.json({ connection }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
