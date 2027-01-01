import Link from 'next/link';

import type { PublicAssetSummary } from '../../lib/public-registry';
import styles from '../../styles/explore.module.css';

export function ExploreResults({ assets }: { readonly assets: readonly PublicAssetSummary[] }) {
  if (assets.length === 0) {
    return (
      <div className={styles.emptyState}>
        <span className={styles.emptyGlyph}>⌕</span>
        <h3>No assets match those filters.</h3>
        <p>Try a broader search or clear one of the filters.</p>
        <Link href="/explore">Clear filters</Link>
      </div>
    );
  }

  return (
    <div className={styles.assetGrid}>
      {assets.map((asset) => {
        const assetHref = `/assets/${encodeURIComponent(asset.publisher)}/${asset.id
          .split('/')
          .map(encodeURIComponent)
          .join('/')}`;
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
                <span key={`${target.language}-${target.framework ?? ''}-${target.platform ?? ''}`}>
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
  );
}
