import Link from 'next/link';

import { Container, Stack, Text } from '@simplify-dev/ui';
import type { Metadata } from 'next';

import { AuthBackground } from '../../components/auth-background';
import { AuthShowcase } from '../../components/auth-showcase';
import { SignInButton } from '../../components/sign-in-button';
import styles from '../../styles/sign-in.module.css';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to manage your Simplify organizations and assets.',
};

export default function SignInPage() {
  return (
    <main className={styles.page}>
      <AuthBackground />
      <section className={styles.authColumn} aria-labelledby="sign-in-title">
        <Container size="sm">
          <div className={styles.authContent}>
            <Link className={styles.brand} href="/" aria-label="Simplify home">
              <span className={styles.mark} aria-hidden="true">
                s.
              </span>
              <span>
                simplify<span className={styles.brandDot}>.</span>dev
              </span>
            </Link>
            <div className={styles.card}>
              <Stack gap="6">
                <Stack gap="3">
                  <span className={styles.kicker}>YOUR WORKSPACE, IN REACH</span>
                  <Stack gap="2">
                    <Text id="sign-in-title" as="h1" variant="lead" weight="semibold">
                      Welcome back.
                    </Text>
                    <Text as="p" tone="muted">
                      Sign in to manage your organizations, compose assets and publish reusable
                      software.
                    </Text>
                  </Stack>
                </Stack>
                <SignInButton />
                <div className={styles.divider}>
                  <span>SECURE ACCESS</span>
                </div>
                <Text as="p" tone="muted" variant="caption">
                  GitHub sign-in verifies your Simplify identity. Repository access is separately
                  authorized through the GitHub App when your organization connects an account.
                </Text>
              </Stack>
            </div>
            <div className={styles.authFoot}>
              <span>Built for software worth reusing.</span>
              <span>© simplify.dev</span>
            </div>
          </div>
        </Container>
      </section>
      <div className={styles.visualColumn}>
        <AuthShowcase />
      </div>
    </main>
  );
}
