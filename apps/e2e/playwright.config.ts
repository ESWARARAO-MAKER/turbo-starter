import { defineConfig } from "@playwright/test";
import { ensureTestDatabase } from "@starter/db/testing";
import { API_PORT, API_URL, REDIS_URL, REPO_ROOT, WEB_PORT, WEB_URL } from "./env.js";

// Servers start before global setup runs, so the database must exist (and be migrated) before that.
const databaseUrl = await ensureTestDatabase("starter_e2e");
const reuse = !process.env["CI"];

export default defineConfig({
  testDir: "./tests",
  workers: 1, // all tests share one database
  retries: process.env["CI"] ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: WEB_URL,
    // The installed Chrome is used, so no browser download is needed. CI runners ship with Chrome.
    channel: "chrome",
    timezoneId: "UTC", // the API runs with APP_TIMEZONE=UTC, so "today" matches in both
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
  ],
  webServer: [
    {
      command: "pnpm --filter @starter/api exec tsx src/server.ts",
      cwd: REPO_ROOT,
      url: `${API_URL}/health`,
      reuseExistingServer: reuse,
      env: {
        API_PORT: String(API_PORT),
        WEB_ORIGIN: WEB_URL,
        DATABASE_URL: databaseUrl,
        REDIS_URL,
        APP_TIMEZONE: "UTC",
        LOG_LEVEL: "warn",
      },
    },
    {
      // A production build, so the tests run against what would really be served.
      command: `pnpm --filter @starter/web exec next build && pnpm --filter @starter/web exec next start -p ${WEB_PORT}`,
      cwd: REPO_ROOT,
      url: WEB_URL,
      timeout: 240_000,
      reuseExistingServer: reuse,
      env: { NEXT_PUBLIC_API_URL: API_URL },
    },
  ],
});
