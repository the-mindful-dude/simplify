import { Suspense } from 'react';

import { CatalogSkeleton } from '../components/catalog-skeleton';
import { RegistryContent } from '../components/registry-content';

export default function HomePage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <RegistryContent />
    </Suspense>
  );
}
