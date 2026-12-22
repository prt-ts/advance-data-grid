import { config } from "@workspace/eslint-config/react-internal"
import { defineConfig } from "eslint/config"

export default defineConfig(config, {
  files: ["src/formulas/**", "src/excel/**"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex:
              "^(react|react-dom|recharts)(/.*)?$|^@tanstack/react-|^@base-ui/|^@dnd-kit/",
            message:
              "formulas and excel entries must stay usable from server code.",
            allowTypeImports: true,
          },
          {
            regex: "^(@/|(\\.\\./)+)(components|hooks)(/|$)",
            message:
              "formulas and excel entries must not depend on React components.",
          },
        ],
      },
    ],
  },
})
