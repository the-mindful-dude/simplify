import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Card, Container, Stack, Text } from '@simplify-dev/ui';

import { getAuth } from '@simplify-dev/module-auth/server';
import { SignOutButton } from '../../components/sign-out-button';
import styles from '../../styles/studio.module.css';

export const dynamic = 'force-dynamic';

export default async function StudioPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/sign-in');

  return (
    <main className={styles.page}>
      <Container size="lg">
        <Stack gap="6">
          <div className={styles.heading}>
            <Stack gap="2">
              <Text as="p" tone="muted" variant="label">
                SIMPLIFY STUDIO
              </Text>
              <Text as="h1" variant="lead" weight="semibold">
                Your workspace starts here
              </Text>
              <Text as="p" tone="muted">
                You are signed in as {session.user.name || session.user.email}. Organization
                management and publishing controls will appear here as their authorized API
                workflows are implemented.
              </Text>
            </Stack>
            <SignOutButton />
          </div>
          <Card variant="default" className={styles.identity}>
            <Stack gap="2">
              <Text as="p" variant="label" tone="muted">
                AUTHENTICATED IDENTITY
              </Text>
              <Text as="p" weight="medium">
                {session.user.name || 'GitHub user'}
              </Text>
              <Text as="p" tone="muted">
                {session.user.email}
              </Text>
              <Text as="p" tone="muted" variant="caption">
                User ID: {session.user.id}
              </Text>
            </Stack>
          </Card>
        </Stack>
      </Container>
    </main>
  );
}
