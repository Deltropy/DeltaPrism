import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3271'
export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL, channel: process.env.PW_CHANNEL, locale: 'en-US',
    viewport: { width: 1440, height: 844 }, colorScheme: 'light', screenshot: 'only-on-failure',
  },
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 3 : undefined,
  expect: { timeout: 20000 },
  webServer: {
    command: 'pnpm dev --hostname 127.0.0.1 --port 3271',
    url: baseURL, reuseExistingServer: !process.env.CI, timeout: 180000,
  },
})
