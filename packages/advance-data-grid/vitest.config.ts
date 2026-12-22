import { fileURLToPath } from "node:url"
import { playwright } from "@vitest/browser-playwright"
import { configDefaults, defineConfig } from "vitest/config"

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url))

const serverTests = "tests/formulas/**"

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
          exclude: [...configDefaults.exclude, serverTests],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          include: [`${serverTests}/*.test.ts`],
          environment: "node",
        },
      },
    ],
  },
})
