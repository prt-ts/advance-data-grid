import { createRequire } from "node:module"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

import { fluentGrid } from "./tests/fluent/vite-plugin.ts"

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
  exclude: ["tests/package/**", "tests/fluent/**", ...serverTests],
  browser: {
    enabled: true,
    headless: true,
    provider: playwright(),
    instances: [{ browser: "chromium" as const }],
  },
})

const react18Alias = [
  { find: /^react(?=\/|$)/, replacement: react18("react") },
  { find: /^react-dom(?=\/|$)/, replacement: react18("react-dom") },
]

const tests = (path: string) =>
  fileURLToPath(new URL(`./tests/${path}`, import.meta.url))

// the same test files, given the Fluent Grid and a FluentProvider around each render
const fluentAlias = [
  {
    find: /^@prt-ts\/advance-data-grid(\/wrangler)?$/,
    replacement: "virtual:fluent-grid$1",
  },
  {
    find: /^vitest-browser-react$/,
    replacement: tests("fluent/render.tsx"),
  },
  {
    find: /^\.\/host-theme\.css$/,
    replacement: tests("fluent/no-theme.css"),
  },
]

const fluentTest = (reactVersion: string) => {
  const shared = browserTest(reactVersion)
  return {
    ...shared,
    setupFiles: [...shared.setupFiles, "tests/fluent/setup.ts"],
    exclude: [
      "tests/package/**",
      ...serverTests,
      // charts are shadcn-only, and tests/fluent has its own theme tests
      "tests/charts.test.tsx",
      "tests/theme.test.tsx",
    ],
    browser: {
      ...shared.browser,
      // a listed test waits for parts that don't exist yet: don't wait for the whole test timeout
      provider: playwright({ actionTimeout: 5_000 }),
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: [
      { find: /^@prt-ts\/advance-data-grid$/, replacement: src("index.ts") },
      {
        find: /^@prt-ts\/advance-data-grid\/(headless|excel|charts|formulas|wrangler|monaco|fluent|fluent\/wrangler)$/,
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
      "react-dom/server",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-table",
      "@tanstack/react-table/static-functions",
      "@tanstack/react-virtual",
      "@dnd-kit/core",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "vitest-browser-react",
      "vitest-browser-react/pure",
      "@base-ui/react/button",
      "@base-ui/react/menu",
      "@base-ui/react/checkbox",
      "@base-ui/react/dialog",
      "@base-ui/react/input",
      "@base-ui/react/popover",
      "@base-ui/react/radio",
      "@base-ui/react/radio-group",
      "@base-ui/react/switch",
      "@base-ui/react/tabs",
      "class-variance-authority",
      "cn",
      "lucide-react",
      "@fluentui/react-components",
      "@fluentui/react-icons",
      "@monaco-editor/react",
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
          alias: react18Alias,
        },
        test: {
          ...browserTest("18"),
          name: "browser-react-18",
        },
      },
      {
        extends: true,
        plugins: [fluentGrid()],
        cacheDir: "node_modules/.vite-fluent",
        resolve: { alias: fluentAlias },
        test: { ...fluentTest("19"), name: "fluent" },
      },
      {
        extends: true,
        plugins: [fluentGrid()],
        cacheDir: "node_modules/.vite-fluent-react-18",
        resolve: { alias: [...fluentAlias, ...react18Alias] },
        test: { ...fluentTest("18"), name: "fluent-react-18" },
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
