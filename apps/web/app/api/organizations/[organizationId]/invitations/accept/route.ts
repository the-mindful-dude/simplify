import {
  authenticatedUserId,
  organizationErrorResponse,
  organizationMembershipService,
  privateOrganizationHeaders,
  trustedMutation,
} from '../../../../../../lib/organization-api';

export const dynamic = 'force-dynamic';

type RouteContext = { readonly params: Promise<{ readonly organizationId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const rejected = trustedMutation(request);
  if (rejected) return rejected;

  try {
    const userId = await authenticatedUserId(request);
    if (!userId) {
      return Response.json(
        { error: 'authentication_required' },
        { status: 401, headers: privateOrganizationHeaders },
      );
    }
    const { organizationId } = await context.params;
    const membership = await organizationMembershipService().acceptInvitation(
      organizationId,
      userId,
    );
    return Response.json({ membership }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
