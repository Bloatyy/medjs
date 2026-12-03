import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

import { LOCAL_FRONTEND_PORTS } from '@medicare/shared';

export default defineConfig({
  plugins: [react()],
  server: {
    port: LOCAL_FRONTEND_PORTS.reactDev,
    strictPort: false,
  },
  preview: {
    port: LOCAL_FRONTEND_PORTS.reactPreview,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
    globals: false,
    pool: 'threads',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
    // The storefront tests render the whole homepage, which needs more than
    // the default five seconds on a loaded machine.
    testTimeout: 20000,
  },
});
