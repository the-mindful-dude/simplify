'use client';

import { AppShell } from '@simplify-dev/module-app';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function AppShellClient({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();

  return <AppShell currentPath={pathname}>{children}</AppShell>;
}
