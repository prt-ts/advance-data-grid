import { config } from "@workspace/eslint-config/react-internal"
import { defineConfig } from "eslint/config"

const noUse = "React 18 has no use(). Use useContext."

const react18Syntax = [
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
]

const react18 = {
  files: ["src/**"],
  rules: {
    "no-restricted-properties": [
      "error",
      { object: "React", property: "use", message: noUse },
    ],
    "no-restricted-syntax": ["error", ...react18Syntax],
  },
}

// Both UIs are built on this code, so it depends on neither.
const shared = {
  files: ["src/shared/**", "src/headless/**", "src/lib/**"],
  ignores: ["src/lib/utils.ts"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex:
              "^(@base-ui|@fluentui)/|^(lucide-react|cn|class-variance-authority)(/|$)",
            message: "Shared code must not depend on a UI library.",
          },
          {
            regex:
              "^(@/|(\\.\\.?/)+)(components|charts|wrangler|fluent)(/|$)|^@/index$|^@prt-ts/advance-data-grid(/|$)|^(@/lib|\\.\\.?(/lib)?)/utils$",
            message: "Shared code must not depend on one of the UIs.",
          },
        ],
      },
    ],
    "no-restricted-syntax": [
      "error",
      ...react18Syntax,
      {
        selector: "JSXAttribute[name.name='className'] > Literal",
        message: "Class names belong to the UIs.",
      },
    ],
  },
}

const shadcn = {
  files: ["src/*.ts", "src/{components,charts,wrangler}/**"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex:
              "^@fluentui/|^@prt-ts/advance-data-grid/fluent$|^(@/|(\\.\\.?/)+)fluent(/|$)",
            message: "The shadcn Grid must not depend on Fluent.",
          },
        ],
      },
    ],
  },
}

const fluent = {
  files: ["src/fluent/**"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex:
              "^@base-ui/|^(lucide-react|cn|class-variance-authority)(/|$)|^@/lib/utils$|^(\\.\\.?/)+lib/utils$",
            message: "The Fluent Grid must not depend on shadcn's libraries.",
          },
          {
            regex:
              "^@prt-ts/advance-data-grid(/|$)|^(@/|(\\.\\./)+)index$|^(@/|(\\.\\.?/)+)(components|charts|wrangler)(/|$)",
            message: "The Fluent Grid must not depend on the shadcn Grid.",
          },
        ],
      },
    ],
  },
}

export default defineConfig(config, react18, shared, shadcn, fluent, {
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
