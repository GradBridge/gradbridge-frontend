import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests run against the REAL backend (VITE_USE_MOCK=false).
 *   E2E_BASE_URL  frontend URL (default http://localhost:5173)
 *   E2E_API_DIR   path to the gradbridge-api repo; when set, the database is re-seeded before the run
 * See docs/E2E.md.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
  },
});
