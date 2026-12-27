import { defineConfig } from 'vitest/config';

// Shell tests exercise Radix overlays, cmdk and React state, so they need a DOM.
export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['@testing-library/jest-dom/vitest', './test/setup.ts'],
    passWithNoTests: true,
    reporters: ['default'],
  },
});
