import { defineConfig } from 'vitest/config';

import sharedConfig from '../../vitest.shared';

// Next.js keeps JSX as "preserve"; DOM tests need the automatic runtime.
export default defineConfig({
  ...sharedConfig,
  esbuild: {
    ...sharedConfig.esbuild,
    jsx: 'automatic',
  },
});
