import Link from 'next/link';
import type { Metadata } from 'next';

import { getPublicCatalog, PublicRegistryError } from '../../lib/public-registry';
import { buildExploreHref, parseExploreQuery } from '../../lib/explore-query';
import { ExploreFilters } from '../../components/explore/explore-filters';
import { ExploreResults } from '../../components/explore/explore-results';
import styles from '../../styles/explore.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Explore',
  description: 'Explore public reusable software assets in the Simplify registry.',
};

function catalogErrorMessage(error: unknown): string {
  if (error instanceof PublicRegistryError) {
    if (error.code === 'not_configured') {
      return 'The public registry API is not configured. Set REGISTRY_API_URL for the web application.';
    }
    return 'The registry API could not be reached or is temporarily unavailable. Check the API service and try again.';
  }
  return 'The public registry could not be loaded. Try again shortly.';
}

export default async function ExplorePage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseExploreQuery(await searchParams);
  const { query, publisher, category, cursor } = filters;
  let page;
  let errorMessage: string | undefined;

  try {
    page = await getPublicCatalog({
      ...(query ? { query } : {}),
      ...(publisher ? { publisher } : {}),
      ...(category ? { category } : {}),
      ...(cursor ? { cursor } : {}),
    });
  } catch (error) {
    errorMessage = catalogErrorMessage(error);
  }

  const nextHref = page?.nextCursor ? buildExploreHref(filters, page.nextCursor) : '/explore';
  const retryHref = buildExploreHref(filters, cursor);

  return (
    <main id="main" className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand} aria-label="Simplify home">
            <span className={styles.brandMark}>s</span>
            <span>
              simplify<span className={styles.brandDot}>.dev</span>
            </span>
          </Link>
          <nav className={styles.nav} aria-label="Main navigation">
            <Link href="/explore" aria-current="page">
              Explore
            </Link>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#asset-types">Asset types</Link>
          </nav>
          <Link href="/sign-in" className={styles.signIn}>
            Studio sign in ↗
          </Link>
        </div>
      </header>

      <section className={styles.intro}>
        <div className={styles.kicker}>PUBLIC REGISTRY</div>
        <h1>
          Find software worth <em>reusing.</em>
        </h1>
        <p>
          Explore independently versioned components, functional blocks, logic, integrations and
          recipes.
        </p>
      </section>

      <section className={styles.catalog} aria-labelledby="catalog-title">
        <div className={styles.catalogHeading}>
          <div>
            <div className={styles.kicker}>THE COLLECTION</div>
            <h2 id="catalog-title">Explore assets</h2>
          </div>
          {page ? (
            <span className={styles.resultCount}>{page.assets.length} assets on this page</span>
          ) : null}
        </div>

        <ExploreFilters query={query} publisher={publisher} category={category} />

        {errorMessage ? (
          <div className={styles.notice} role="alert">
            <span className={styles.noticeMark}>!</span>
            <div>
              <b>Catalog unavailable</b>
              <p>{errorMessage}</p>
              <Link href={retryHref}>Retry catalog request</Link>
            </div>
          </div>
        ) : null}

        {page ? <ExploreResults assets={page.assets} /> : null}

        {page?.nextCursor ? (
          <div className={styles.pagination}>
            <Link href={nextHref}>
              Load more assets <span aria-hidden="true">↓</span>
            </Link>
          </div>
        ) : null}
      </section>

      <footer className={styles.footer}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark}>s</span>
          <span>
            simplify<span className={styles.brandDot}>.dev</span>
          </span>
        </Link>
        <span>Public discovery. Organization-owned publishing.</span>
      </footer>
    </main>
  );
}
