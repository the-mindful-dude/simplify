import Link from 'next/link';
import { Button, InputField, Select } from '@simplify-dev/ui';
import type { Metadata } from 'next';

import {
  getPublicCatalog,
  PublicRegistryError,
  type PublicAssetCategory,
} from '../../lib/public-registry';
import styles from '../../styles/explore.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Explore',
  description: 'Explore public reusable software assets in the Simplify registry.',
};

const categories: readonly { value: PublicAssetCategory | ''; label: string }[] = [
  { value: '', label: 'All categories' },
  { value: 'ui', label: 'UI components' },
  { value: 'blocks', label: 'Blocks' },
  { value: 'logic', label: 'Logic' },
  { value: 'integrations', label: 'Integrations' },
  { value: 'recipes', label: 'Recipes' },
  { value: 'templates', label: 'Templates' },
];

function first(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

function catalogErrorMessage(error: unknown): string {
  if (error instanceof PublicRegistryError) {
    return error.code === 'unavailable'
      ? 'The public registry API is not connected. Configure REGISTRY_API_URL and make sure the registry API is running.'
      : 'The public registry could not return this catalog. Try again shortly.';
  }
  return 'The public registry could not be loaded. Try again shortly.';
}

export default async function ExplorePage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = first(params.q).slice(0, 100);
  const publisher = first(params.publisher).slice(0, 256);
  const rawCategory = first(params.category);
  const category = categories.some((item) => item.value === rawCategory && item.value !== '')
    ? (rawCategory as PublicAssetCategory)
    : undefined;
  const cursor = first(params.cursor);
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

  const nextParams = new URLSearchParams();
  if (query) nextParams.set('q', query);
  if (publisher) nextParams.set('publisher', publisher);
  if (category) nextParams.set('category', category);
  if (page?.nextCursor) nextParams.set('cursor', page.nextCursor);
  const nextHref = nextParams.size > 0 ? `/explore?${nextParams.toString()}` : '/explore';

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

        <form className={styles.filters} action="/explore" method="get">
          <InputField
            label="Search"
            type="search"
            name="q"
            placeholder="Search by name, publisher or capability"
            defaultValue={query}
            maxLength={100}
            size="md"
            slots={{
              root: styles.searchField!,
              label: styles.filterLabel!,
              control: styles.formControl!,
              input: styles.formInput!,
            }}
          />
          <div className={styles.categoryField}>
            <span id="category-filter-label">Category</span>
            <Select name="category" defaultValue={category ?? 'all'}>
              <Select.Trigger
                aria-labelledby="category-filter-label"
                className={styles.categoryTrigger!}
              >
                <Select.Value placeholder="All categories" />
                <Select.Icon />
              </Select.Trigger>
              <Select.Content>
                {categories.map((item) => (
                  <Select.Item key={item.value || 'all'} value={item.value || 'all'}>
                    {item.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
          <InputField
            label="Publisher"
            name="publisher"
            placeholder="Any publisher"
            defaultValue={publisher}
            maxLength={256}
            size="md"
            slots={{
              root: styles.publisherField!,
              label: styles.filterLabel!,
              control: styles.formControl!,
              input: styles.formInput!,
            }}
          />
          <Button type="submit" variant="primary" size="md" trailing="↗">
            Search
          </Button>
        </form>

        {errorMessage ? (
          <div className={styles.notice} role="alert">
            <span className={styles.noticeMark}>!</span>
            <div>
              <b>Catalog unavailable</b>
              <p>{errorMessage}</p>
            </div>
          </div>
        ) : null}

        {page && page.assets.length > 0 ? (
          <div className={styles.assetGrid}>
            {page.assets.map((asset) => {
              const assetHref = `/assets/${encodeURIComponent(asset.publisher)}/${asset.id.split('/').map(encodeURIComponent).join('/')}`;
              return (
                <Link className={styles.assetCard} href={assetHref} key={asset.id}>
                  <div className={styles.cardMeta}>
                    <span className={styles.category}>{asset.category}</span>
                    <span className={styles.status}>{asset.status}</span>
                  </div>
                  <div className={styles.assetIdentity}>
                    <h3>{asset.name}</h3>
                    <span className={styles.version}>v{asset.version}</span>
                  </div>
                  <p className={styles.description}>{asset.description}</p>
                  <div className={styles.targetList}>
                    {asset.targets.slice(0, 3).map((target) => (
                      <span
                        key={`${target.language}-${target.framework ?? ''}-${target.platform ?? ''}`}
                      >
                        {[target.language, target.framework].filter(Boolean).join(' · ')}
                      </span>
                    ))}
                  </div>
                  <div className={styles.cardFooter}>
                    <span>
                      by <b>{asset.publisher}</b>
                    </span>
                    <span className={styles.inspect}>Inspect asset ↗</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : null}

        {page && page.assets.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyGlyph}>⌕</span>
            <h3>No assets match those filters.</h3>
            <p>Try a broader search or clear one of the filters.</p>
            <Link href="/explore">Clear filters</Link>
          </div>
        ) : null}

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
