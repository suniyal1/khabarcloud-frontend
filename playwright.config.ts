import { defineConfig, devices } from "@playwright/test";

// End-to-end checks against production builds (run `pnpm build` first). Uses the installed Google Chrome (channel "chrome").
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 375, height: 812 } } },
  ],
  webServer: [
    { command: "pnpm --filter @khabarcloud/site start", url: "http://localhost:4100/", reuseExistingServer: true, timeout: 120_000 },
    { command: "pnpm --filter @khabarcloud/studio start", url: `${process.env.KC_STUDIO_URL ?? "http://localhost:4101"}/login`, reuseExistingServer: true, timeout: 120_000 },
    { command: "pnpm --filter @khabarcloud/plugin-host start", url: "http://localhost:4102/plugins/mandi-bhav/index.html", reuseExistingServer: true, timeout: 60_000 },
  ],
});
