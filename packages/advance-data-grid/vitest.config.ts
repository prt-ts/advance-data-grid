import { fileURLToPath } from "node:url"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@prt-ts\/advance-data-grid$/, replacement: src("index.ts") },
      {
        find: /^@prt-ts\/advance-data-grid\/(headless|excel|charts|formulas)$/,
        replacement: src("$1/index.ts"),
      },
      { find: /^@\//, replacement: src("") },
    ],
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "browser",
          include: ["tests/**/*.test.{ts,tsx}"],
          exclude: ["tests/package/**"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        test: {
          name: "package",
          include: ["tests/package/**/*.test.ts"],
          environment: "node",
          testTimeout: 60_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
})
