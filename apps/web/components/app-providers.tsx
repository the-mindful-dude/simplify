'use client';

import { createAppQueryClient } from '@simplify-dev/module-core';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';

/**
 * Browser-session query infrastructure. The client is created once per mounted
 * provider, never at module scope, so caches are never shared across sessions.
 */
export function AppProviders({ children }: { readonly children: ReactNode }) {
  const [queryClient] = useState(createAppQueryClient);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
