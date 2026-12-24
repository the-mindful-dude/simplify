import { toNextJsHandler } from 'better-auth/next-js';

import { getAuth } from '@simplify-dev/module-auth/server';

/** Keep Better Auth initialization request-time so builds do not need secrets. */
export async function GET(request: Request) {
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  return toNextJsHandler(getAuth()).POST(request);
}
