import { config } from "@workspace/eslint-config/react-internal"
import { defineConfig } from "eslint/config"

const noUse = "React 18 has no use(). Use useContext."

const react18 = {
  files: ["src/**"],
  rules: {
    "no-restricted-properties": [
      "error",
      { object: "React", property: "use", message: noUse },
    ],
    "no-restricted-syntax": [
      "error",
      {
        selector:
          "ImportDeclaration[source.value='react'] > ImportSpecifier[imported.name='use']",
        message: noUse,
      },
      {
        selector:
          "JSXOpeningElement:has(> JSXAttribute[name.name='value']) > JSXIdentifier[name=/Context$/]",
        message: "React 18 needs <Context.Provider value>.",
      },
    ],
  },
}

export default defineConfig(config, react18, {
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
