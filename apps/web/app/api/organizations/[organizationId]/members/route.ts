import { createOrganizationStore } from '@simplify-dev/server-persistence/server';

import {
  authenticatedUserId,
  organizationErrorResponse,
  organizationMembershipService,
  privateOrganizationHeaders,
  trustedMutation,
} from '../../../../../lib/organization-api';

export const dynamic = 'force-dynamic';

type RouteContext = { readonly params: Promise<{ readonly organizationId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const userId = await authenticatedUserId(request);
    if (!userId) {
      return Response.json(
        { error: 'authentication_required' },
        { status: 401, headers: privateOrganizationHeaders },
      );
    }
    const { organizationId } = await context.params;
    const members = await organizationMembershipService().listMembers({ organizationId, userId });
    return Response.json({ members }, { headers: privateOrganizationHeaders });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}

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
    const body: unknown = await request.json();
    if (
      !body ||
      typeof body !== 'object' ||
      !('email' in body) ||
      typeof body.email !== 'string' ||
      !('role' in body) ||
      typeof body.role !== 'string'
    ) {
      return Response.json(
        { error: 'invalid_invitation' },
        { status: 400, headers: privateOrganizationHeaders },
      );
    }

    const email = body.email.trim().toLowerCase();
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return Response.json(
        { error: 'invalid_invitation' },
        { status: 400, headers: privateOrganizationHeaders },
      );
    }

    const { organizationId } = await context.params;
    const service = organizationMembershipService();
    // Authorize before looking up an email to prevent unauthorized account enumeration.
    await service.require({ organizationId, userId }, 'members.invite');
    const store = createOrganizationStore(process.env.DATABASE_URL);
    const invitee = await store.transaction((transaction) => transaction.findUserByEmail(email));
    if (!invitee || !invitee.emailVerified) {
      return Response.json(
        { error: 'invitee_not_found' },
        { status: 404, headers: privateOrganizationHeaders },
      );
    }
    const membership = await service.inviteMember({
      organizationId,
      userId,
      inviteeUserId: invitee.id,
      role: body.role as 'owner' | 'admin' | 'publisher' | 'maintainer' | 'member',
    });
    return Response.json(
      { membership, invitee: { name: invitee.name, email: invitee.email } },
      { status: 201, headers: privateOrganizationHeaders },
    );
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
