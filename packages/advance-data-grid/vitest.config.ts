import { createRequire } from "node:module"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url))

declare module "vitest" {
  export interface ProvidedContext {
    ci: boolean
    /** The major version of React the browser tests must run on. */
    reactVersion: string
  }
}

const requireReact18 = createRequire(
  createRequire(import.meta.url).resolve("@workspace/react-18/package.json")
)
const react18 = (name: string) =>
  dirname(requireReact18.resolve(`${name}/package.json`))

// run in node, without a page
const serverTests = ["tests/formulas/**", "tests/headless/**"]

// a new object each time: Vitest changes the config it is given
const browserTest = (reactVersion: string) => ({
  provide: { ci: Boolean(process.env.CI), reactVersion },
  setupFiles: ["tests/setup.ts"],
  include: ["tests/**/*.test.{ts,tsx}"],
  exclude: ["tests/package/**", ...serverTests],
  browser: {
    enabled: true,
    headless: true,
    provider: playwright(),
    instances: [{ browser: "chromium" as const }],
  },
})

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: [
      { find: /^@prt-ts\/advance-data-grid$/, replacement: src("index.ts") },
      {
        find: /^@prt-ts\/advance-data-grid\/(headless|excel|charts|formulas|wrangler|fluent)$/,
        replacement: src("$1/index.ts"),
      },
      { find: /^@\//, replacement: src("") },
    ],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-table",
      "@tanstack/react-table/static-functions",
      "@tanstack/react-virtual",
      "@dnd-kit/core",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "vitest-browser-react",
      "@base-ui/react/button",
      "@base-ui/react/menu",
      "@base-ui/react/checkbox",
      "@base-ui/react/input",
      "@base-ui/react/popover",
      "@base-ui/react/radio",
      "@base-ui/react/radio-group",
      "@base-ui/react/switch",
      "class-variance-authority",
      "cn",
      "lucide-react",
      "@fluentui/react-components",
      "@fluentui/react-icons",
      "exceljs",
      "recharts",
    ],
  },
  test: {
    projects: [
      { extends: true, test: { ...browserTest("19"), name: "browser" } },
      {
        extends: true,
        cacheDir: "node_modules/.vite-react-18",
        resolve: {
          alias: [
            { find: /^react(?=\/|$)/, replacement: react18("react") },
            { find: /^react-dom(?=\/|$)/, replacement: react18("react-dom") },
          ],
        },
        test: {
          ...browserTest("18"),
          name: "browser-react-18",
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          include: serverTests.map((path) => `${path}/*.test.ts`),
          environment: "node",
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
