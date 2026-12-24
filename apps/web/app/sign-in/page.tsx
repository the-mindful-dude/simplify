import { Card, Container, Stack, Text } from '@simplify-dev/ui';
import type { Metadata } from 'next';

import { SignInButton } from '../../components/sign-in-button';
import styles from '../../styles/sign-in.module.css';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to manage your Simplify organizations and assets.',
};

export default function SignInPage() {
  return (
    <main className={styles.page}>
      <Container size="sm">
        <Card variant="elevated" className={styles.card}>
          <Stack gap="5">
            <div className={styles.mark} aria-hidden="true">
              s
            </div>
            <Stack gap="2">
              <Text as="h1" variant="lead" weight="semibold">
                Sign in to Simplify
              </Text>
              <Text as="p" tone="muted">
                Use your GitHub account to access organization-owned assets, integrations and
                publishing workflows.
              </Text>
            </Stack>
            <SignInButton />
            <Text as="p" tone="muted" variant="caption">
              GitHub sign-in authenticates your Simplify identity. Repository access is separately
              authorized through the GitHub App.
            </Text>
          </Stack>
        </Card>
      </Container>
    </main>
  );
}
