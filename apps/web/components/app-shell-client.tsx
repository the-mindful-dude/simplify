'use client';

import { AppShell } from '@simplify-dev/module-app';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function AppShellClient({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();

  if (pathname === '/sign-in' || pathname.startsWith('/sign-in/')) return children;

  return <AppShell currentPath={pathname}>{children}</AppShell>;
}
