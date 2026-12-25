import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:5192";
export default defineConfig({
  testDir: "tests",
  workers: 2,
  timeout: 30000,
  expect: { timeout: 4500 },
  use: {
    baseURL,
    channel: "chrome",
    headless: true,
    screenshot: "only-on-failure",
  },
  globalSetup: "./scripts/test-server.mjs",
});
