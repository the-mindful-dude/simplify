import 'server-only';

import { getAuth, isTrustedAuthOrigin } from '@simplify-dev/module-auth/server';
import { createOrganizationStore } from '@simplify-dev/server-persistence/server';
import {
  OrganizationAuthorizationError,
  OrganizationMembershipService,
} from '@simplify-dev/organizations';

export const privateOrganizationHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  Pragma: 'no-cache',
  Vary: 'Cookie',
};

export async function authenticatedUserId(request: Request): Promise<string | null> {
  const session = await getAuth().api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

export function organizationMembershipService() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  return new OrganizationMembershipService({
    store: createOrganizationStore(process.env.DATABASE_URL),
  });
}

export function trustedMutation(request: Request): Response | null {
  const origin = request.headers.get('origin');
  if (!origin || !isTrustedAuthOrigin(origin)) {
    return Response.json(
      { error: 'origin_not_allowed' },
      { status: 403, headers: privateOrganizationHeaders },
    );
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return Response.json(
      { error: 'json_required' },
      { status: 415, headers: privateOrganizationHeaders },
    );
  }
  return null;
}

export function organizationErrorResponse(error: unknown): Response {
  if (error instanceof OrganizationAuthorizationError) {
    const status =
      error.code === 'permission_denied'
        ? 403
        : error.code === 'membership_not_found' || error.code === 'invitation_not_found'
          ? 404
          : error.code === 'membership_not_active'
            ? 403
            : error.code === 'member_already_exists'
              ? 409
              : error.code === 'last_owner'
                ? 409
                : 400;
    return Response.json({ error: error.code }, { status, headers: privateOrganizationHeaders });
  }
  return Response.json(
    { error: 'organization_operation_unavailable' },
    { status: 503, headers: privateOrganizationHeaders },
  );
}
