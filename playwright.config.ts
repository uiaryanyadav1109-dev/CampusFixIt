import { defineConfig, devices } from '@playwright/test'

/**
 * playwright.config.ts
 * CampusFixIt End-to-End & Mobile QA Configuration.
 * Uses system Chrome and Edge to run E2E browser tests across desktop and mobile viewports.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false, // Run deterministically
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // Deterministic sequential test execution
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.APP_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },
  projects: [
    // 1. Desktop Browser (1280x720)
    {
      name: 'desktop-chrome',
      use: {
        channel: 'chrome',
        viewport: { width: 1280, height: 720 },
      },
    },
    // 2. Mobile Viewport (360px - Android / Small device per requirements)
    {
      name: 'mobile-360px',
      use: {
        channel: 'chrome',
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
      },
    },
    // 3. Mobile Viewport (390px - iPhone 12/13/14)
    {
      name: 'mobile-390px',
      use: {
        channel: 'chrome',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: 'npx next start -p 3000',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
