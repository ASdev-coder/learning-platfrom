import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    passWithNoTests: true,
    css: false,
    restoreMocks: true,
    // Above the 5 s `asyncUtilTimeout` in src/test/setup.ts, so a slow wait fails with its own message.
    testTimeout: 15_000,
    // The api URL is fixed in tests so MSW handlers and the client agree.
    env: {
      VITE_API_URL: 'http://api.test',
    },
  },
});
