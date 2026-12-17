const { defineConfig } = require('@playwright/test');

/**
 * The scenes that take the screenshots of the Schemer help (#309): `npm run help-screenshots`, then
 * `npm run build-help`. Kept apart from the browser suite of playwright.schemer.config.cjs, so the suite does not take
 * longer and a scene that fails does not fail it. One worker, so that the scenes do not compete for the dev server and
 * every picture is taken the same way.
 */
module.exports = defineConfig({
  testDir: './e2e/help',
  testMatch: '*.help.spec.js',
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: {
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    headless: true,
    baseURL: 'http://127.0.0.1:4210',
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'npx ng serve schemer --host 127.0.0.1 --port 4210',
    url: 'http://127.0.0.1:4210',
    reuseExistingServer: !process.env.CI,
    timeout: 180000
  }
});
