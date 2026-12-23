import { getAuth, isTrustedAuthOrigin } from '@simplify-dev/module-auth/server';
import { OrganizationAuthorizationError, OrganizationService } from '@simplify-dev/organizations';
import { createOrganizationStore } from '@simplify-dev/server-persistence/server';

export const dynamic = 'force-dynamic';

const noStore = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie' };

function service() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  return new OrganizationService({ store: createOrganizationStore(process.env.DATABASE_URL) });
}

async function authenticatedUser(request: Request) {
  return getAuth().api.getSession({ headers: request.headers });
}

export async function GET(request: Request) {
  try {
    const session = await authenticatedUser(request);
    if (!session)
      return Response.json({ error: 'authentication_required' }, { status: 401, headers: noStore });
    const organizations = await service().listForUser(session.user.id);
    return Response.json({ organizations }, { headers: noStore });
  } catch {
    return Response.json(
      { error: 'organization_directory_unavailable' },
      { status: 503, headers: noStore },
    );
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || !isTrustedAuthOrigin(origin)) {
    return Response.json({ error: 'origin_not_allowed' }, { status: 403, headers: noStore });
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return Response.json({ error: 'json_required' }, { status: 415, headers: noStore });
  }

  try {
    const session = await authenticatedUser(request);
    if (!session)
      return Response.json({ error: 'authentication_required' }, { status: 401, headers: noStore });
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || !('name' in body) || typeof body.name !== 'string') {
      return Response.json({ error: 'invalid_organization' }, { status: 400, headers: noStore });
    }
    const slug = 'slug' in body && typeof body.slug === 'string' ? body.slug : undefined;
    const created = await service().create({
      userId: session.user.id,
      name: body.name,
      ...(slug ? { slug } : {}),
    });
    return Response.json(created, { status: 201, headers: noStore });
  } catch (error) {
    if (error instanceof OrganizationAuthorizationError) {
      const status = error.code === 'organization_slug_taken' ? 409 : 400;
      return Response.json({ error: error.code }, { status, headers: noStore });
    }
    return Response.json(
      { error: 'organization_creation_unavailable' },
      { status: 503, headers: noStore },
    );
  }
}
