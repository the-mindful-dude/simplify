import type { ReactNode } from 'react';

import { AppShellClient } from '../../components/app-shell-client';

export default function StudioLayout({ children }: { readonly children: ReactNode }) {
  return <AppShellClient>{children}</AppShellClient>;
}
