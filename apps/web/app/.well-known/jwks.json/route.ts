import { getApiJwks } from '@simplify-dev/module-auth/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return Response.json(getApiJwks(), {
      headers: {
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=60',
        'Content-Type': 'application/jwk-set+json',
      },
    });
  } catch {
    return Response.json({ error: 'signing_key_unavailable' }, { status: 503 });
  }
}
