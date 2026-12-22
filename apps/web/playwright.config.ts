import { createHash } from "node:crypto"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig, devices } from "@playwright/test"

// Each checkout gets its own port so parallel worktrees never test each other's servers.
function portFor(dir: string) {
  const hash = createHash("sha1").update(dir).digest().readUInt32BE(0)
  return 3200 + (hash % 6000)
}

const port = process.env.PLAYWRIGHT_PORT
  ? Number(process.env.PLAYWRIGHT_PORT)
  : portFor(dirname(fileURLToPath(import.meta.url)))

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
})
