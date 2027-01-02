import { getAuth } from '@simplify-dev/module-auth/server';
import { OrganizationAuthorizationError } from '@simplify-dev/organizations';

import {
  organizationMembershipService,
  privateOrganizationHeaders,
} from '../../../../../lib/organization-api';
import {
  githubAccountConnectionService,
  githubInstallationStateService,
} from '../../../../../lib/github-account-api';

export const dynamic = 'force-dynamic';

function returnToStudio(request: Request, status: string): Response {
  const destination = new URL('/studio', request.url);
  destination.searchParams.set('github', status);
  return new Response(null, {
    status: 303,
    headers: { ...privateOrganizationHeaders, Location: destination.toString() },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get('state') ?? '';
  const installationId = Number(url.searchParams.get('installation_id'));

  if (url.searchParams.get('setup_action') !== 'install') {
    return returnToStudio(request, 'installation-not-completed');
  }

  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session) return returnToStudio(request, 'authentication-required');

    // State is hashed at rest, expires quickly and is consumed atomically before
    // the callback is allowed to mutate an organization connection.
    const pending = await githubInstallationStateService().consume(state);
    if (
      !pending ||
      pending.userId !== session.user.id ||
      !Number.isSafeInteger(installationId) ||
      installationId <= 0
    ) {
      return returnToStudio(request, 'connection-rejected');
    }

    await organizationMembershipService().require(
      { organizationId: pending.organizationId, userId: session.user.id },
      'github.account.connect',
    );
    await githubAccountConnectionService().connectInstallation(
      pending.organizationId,
      installationId,
    );
    return returnToStudio(request, 'connected');
  } catch (error) {
    if (error instanceof OrganizationAuthorizationError) {
      return returnToStudio(request, 'permission-denied');
    }
    return returnToStudio(request, 'connection-failed');
  }
}
