import {
  getAuth,
  isTrustedAuthOrigin,
  issueApiAccessToken,
} from '@simplify-dev/module-auth/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isTrustedAuthOrigin(request.headers.get('origin'))) {
    return Response.json({ error: 'origin_not_allowed' }, { status: 403 });
  }

  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session) {
      return Response.json(
        { error: 'authentication_required' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return Response.json(issueApiAccessToken(session.user.id), {
      headers: {
        'Cache-Control': 'private, no-store, max-age=0',
        Pragma: 'no-cache',
        Vary: 'Cookie',
      },
    });
  } catch {
    return Response.json(
      { error: 'authentication_unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
