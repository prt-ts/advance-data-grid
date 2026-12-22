import { fileURLToPath } from "node:url"
import { defineConfig } from "tsdown"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "headless/index": "src/headless/index.ts",
    "excel/index": "src/excel/index.ts",
    "charts/index": "src/charts/index.ts",
    "formulas/index": "src/formulas/index.ts",
  },
  format: "esm",
  platform: "neutral",
  dts: true,
  unbundle: true,
  fixedExtension: false,
  deps: { neverBundle: [/^@tanstack\//] },
  alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  copy: [{ from: "src/styles/theme.css", to: "dist" }],
})
