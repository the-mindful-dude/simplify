import {
  authenticatedUserId,
  organizationErrorResponse,
  organizationMembershipService,
  privateOrganizationHeaders,
} from '../../../../../../lib/organization-api';
import { githubAccountConnectionService } from '../../../../../../lib/github-account-api';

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
    const repositories = await githubAccountConnectionService().listRepositories(organizationId);
    return Response.json({ repositories }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
