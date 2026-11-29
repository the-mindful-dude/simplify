import { Link } from '@simplify-dev/ui';
import { Suspense } from 'react';

import { CatalogSkeleton } from '../components/catalog-skeleton';
import { RegistryContent } from '../components/registry-content';

export default function HomePage() {
  return (
    <>
      <Link className="skip-link" href="#main">
        Skip to content
      </Link>
      <Suspense fallback={<CatalogSkeleton />}>
        <RegistryContent />
      </Suspense>
    </>
  );
}
