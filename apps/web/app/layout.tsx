import { tokenCss } from '@simplify-dev/tokens';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { AppProviders } from '../components/app-providers';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'simplify.dev — Software worth reusing',
    template: '%s · simplify.dev',
  },
  description:
    'Discover, inspect, compose and install reusable software assets — from interface components to logic, integrations and complete recipes.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-sd-theme="cocoa" data-sd-mode="dark">
      <head>
        <style>{tokenCss}</style>
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
