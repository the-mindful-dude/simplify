import { Badge, Button, Container, Link, Text } from '@simplify-dev/ui';

import styles from '../styles/site-header.module.css';

interface SiteHeaderProps {
  readonly assetCount: number;
  readonly libraryCount: number;
  readonly schemaVersion: number;
}

/** Sticky product header. Server-rendered; navigation targets real page sections. */
export function SiteHeader({ assetCount, libraryCount, schemaVersion }: SiteHeaderProps) {
  return (
    <header className={styles.header} id="top">
      <Container size="full" className={styles.inner}>
        <Link className={styles.brand} href="#top" aria-label="simplify.dev, back to top">
          <span className={styles.mark} aria-hidden="true" />
          <Text as="span" variant="body" weight="semibold" className={styles.brandText}>
            simplify<span className={styles.brandDot}>.dev</span>
          </Text>
        </Link>

        <nav className={styles.nav} aria-label="Primary">
          <Button asChild variant="ghost" size="sm">
            <Link href="#browse">Browse</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="#status">Status</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" hiddenBelow="md">
            <Link href="#libraries">Libraries</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" hiddenBelow="lg">
            <Link href="#sources">Sources</Link>
          </Button>
        </nav>

        <div className={styles.meta}>
          <Badge variant="neutral" size="sm">
            {assetCount} assets
          </Badge>
          <Badge variant="neutral" size="sm" hiddenBelow="sm">
            {libraryCount} libraries
          </Badge>
          <Badge variant="neutral" size="sm" hiddenBelow="lg">
            schema v{schemaVersion}
          </Badge>
          <Button asChild variant="primary" size="sm">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </Container>
    </header>
  );
}
