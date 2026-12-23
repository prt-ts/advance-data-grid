import { defineConfig, devices } from "@playwright/test"

const port = 3101

export default defineConfig({
  testDir: "./benchmark",
  forbidOnly: !!process.env.CI,
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
})
