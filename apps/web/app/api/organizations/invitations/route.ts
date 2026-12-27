import {
  authenticatedUserId,
  organizationMembershipService,
  privateOrganizationHeaders,
} from '../../../../lib/organization-api';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const userId = await authenticatedUserId(request);
    if (!userId) {
      return Response.json(
        { error: 'authentication_required' },
        { status: 401, headers: privateOrganizationHeaders },
      );
    }
    const invitations = await organizationMembershipService().listPendingInvitationsForUser(userId);
    return Response.json({ invitations }, { headers: privateOrganizationHeaders });
  } catch {
    return Response.json(
      { error: 'invitation_directory_unavailable' },
      { status: 503, headers: privateOrganizationHeaders },
    );
  }
}
