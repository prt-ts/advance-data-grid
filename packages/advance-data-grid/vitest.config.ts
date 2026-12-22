import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url))

export default defineConfig({
  plugins: [tailwindcss()],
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
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-table",
      "@tanstack/react-virtual",
      "vitest-browser-react",
    ],
  },
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
})
