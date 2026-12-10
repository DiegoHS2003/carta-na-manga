import { defineConfig, devices } from '@playwright/test';

/** Testa o site PUBLICADO (sem servidor local): LIVE=1 npx playwright test -c playwright.live.config.ts */
export default defineConfig({
  testDir: 'e2e',
  testMatch: /aovivo\.spec\.ts/,
  timeout: 150_000,
  reporter: 'list',
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'celular', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
});
