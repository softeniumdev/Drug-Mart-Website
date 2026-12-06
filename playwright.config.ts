import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests for the main shopping paths.
 *
 *   npm run test:e2e                      # against http://localhost:3000 (starts `next dev` if needed)
 *   E2E_BASE_URL=https://drugmart.store npm run test:e2e   # against a deployed site
 *
 * Uses the installed Google Chrome, so no browser download is needed.
 */
const baseURL = process.env.E2E_BASE_URL || "http://localhost:3000";
const isLocal = baseURL.includes("localhost");

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: isLocal
    ? {
        command: "npm run dev",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
});
