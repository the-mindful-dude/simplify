import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Container, Stack, Text } from '@simplify-dev/ui';

import { getAuth } from '@simplify-dev/module-auth/server';
import { SignOutButton } from '../../components/sign-out-button';
import { OrganizationOverview } from '../../components/organization-overview';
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
                Manage your organizations, memberships and publishing access from one place.
              </Text>
            </Stack>
            <SignOutButton />
          </div>
          <OrganizationOverview />
        </Stack>
      </Container>
    </main>
  );
}
