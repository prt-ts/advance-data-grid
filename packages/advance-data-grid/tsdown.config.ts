import { fileURLToPath } from "node:url"
import { defineConfig } from "tsdown"

export default defineConfig({
  // dist is overwritten in place so a running playground never sees it vanish; CI builds from a clean checkout
  clean: false,
  entry: {
    index: "src/index.ts",
    "headless/index": "src/headless/index.ts",
    "excel/index": "src/excel/index.ts",
    "charts/index": "src/charts/index.ts",
    "formulas/index": "src/formulas/index.ts",
    "wrangler/index": "src/wrangler/index.ts",
    "monaco/index": "src/monaco/index.ts",
    "fluent/index": "src/fluent/index.ts",
    "fluent/wrangler/index": "src/fluent/wrangler/index.ts",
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
