import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig, devices } from "@playwright/test"

// Each checkout gets its own port so parallel worktrees never test each other's servers.
function portFor(dir: string) {
  const hash = createHash("sha1").update(dir).digest().readUInt32BE(0)
  return 3200 + (hash % 6000)
}

// The first port from `start` nothing listens on: hashes collide, and a killed run can leave a server behind.
function freePortFrom(start: number) {
  const probe = `
    const net = require("node:net")
    const tryPort = (port) => {
      const server = net.createServer()
      server.once("error", () => tryPort(port + 1))
      server.listen(port, () => server.close(() => console.log(port)))
    }
    tryPort(${start})
  `
  return Number(
    execFileSync(process.execPath, ["-e", probe], { encoding: "utf8" })
  )
}

// chosen once in the runner; workers inherit it through the environment
process.env.PLAYWRIGHT_PORT ??= String(
  freePortFrom(portFor(dirname(fileURLToPath(import.meta.url))))
)
const port = Number(process.env.PLAYWRIGHT_PORT)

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
