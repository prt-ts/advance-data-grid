import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url))

declare module "vitest" {
  export interface ProvidedContext {
    ci: boolean
  }
}

// run in node, without a page
const serverTests = ["tests/formulas/**", "tests/headless/**"]

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: [
      { find: /^@prt-ts\/advance-data-grid$/, replacement: src("index.ts") },
      {
        find: /^@prt-ts\/advance-data-grid\/(headless|excel|charts|formulas|wrangler)$/,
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
      "exceljs",
      "recharts",
    ],
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "browser",
          provide: { ci: Boolean(process.env.CI) },
          include: ["tests/**/*.test.{ts,tsx}"],
          exclude: ["tests/package/**", ...serverTests],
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
