import styles from '../../styles/explore.module.css';

export default function ExploreLoading() {
  return (
    <main id="main" className={styles.page} aria-busy="true" aria-label="Loading public registry">
      <div className={styles.intro}>
        <div className={styles.kicker}>PUBLIC REGISTRY</div>
        <h1>
          Find software worth <em>reusing.</em>
        </h1>
        <p>Loading the public asset catalog…</p>
      </div>
      <section className={styles.catalog} aria-label="Loading assets">
        <div className={styles.assetGrid}>
          {Array.from({ length: 6 }, (_, index) => (
            <div className={styles.assetCard} key={index}>
              <div className={styles.skeletonLine} />
              <div className={styles.skeletonTitle} />
              <div className={styles.skeletonLine} />
              <div className={styles.skeletonLine} />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
