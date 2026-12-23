import {
  authenticatedUserId,
  organizationErrorResponse,
  organizationMembershipService,
  privateOrganizationHeaders,
  trustedMutation,
} from '../../../../../../lib/organization-api';
import { ORGANIZATION_ROLES } from '@simplify-dev/organizations';

export const dynamic = 'force-dynamic';

type RouteContext = {
  readonly params: Promise<{ readonly organizationId: string; readonly userId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const rejected = trustedMutation(request);
  if (rejected) return rejected;

  try {
    const actorUserId = await authenticatedUserId(request);
    if (!actorUserId) {
      return Response.json(
        { error: 'authentication_required' },
        { status: 401, headers: privateOrganizationHeaders },
      );
    }
    const body: unknown = await request.json();
    if (
      !body ||
      typeof body !== 'object' ||
      !('role' in body) ||
      typeof body.role !== 'string' ||
      !ORGANIZATION_ROLES.includes(body.role as (typeof ORGANIZATION_ROLES)[number])
    ) {
      return Response.json(
        { error: 'invalid_role' },
        { status: 400, headers: privateOrganizationHeaders },
      );
    }
    const { organizationId, userId } = await context.params;
    const membership = await organizationMembershipService().changeMemberRole(
      { organizationId, userId: actorUserId },
      userId,
      body.role as (typeof ORGANIZATION_ROLES)[number],
    );
    return Response.json({ membership }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const rejected = trustedMutation(request);
  if (rejected) return rejected;

  try {
    const actorUserId = await authenticatedUserId(request);
    if (!actorUserId) {
      return Response.json(
        { error: 'authentication_required' },
        { status: 401, headers: privateOrganizationHeaders },
      );
    }
    const { organizationId, userId } = await context.params;
    const membership = await organizationMembershipService().removeMember(
      { organizationId, userId: actorUserId },
      userId,
    );
    return Response.json({ membership }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
