import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import type { Plugin } from "vitest/config"

const path = (url: string) => fileURLToPath(new URL(url, import.meta.url))

const entries: Record<string, { shadcn: string; fluent?: string }> = {
  "virtual:fluent-grid": {
    shadcn: path("../../src/index.ts"),
    fluent: path("../../src/fluent/index.ts"),
  },
  "virtual:fluent-grid/wrangler": {
    shadcn: path("../../src/wrangler/index.ts"),
    fluent: path("../../src/fluent/wrangler/index.ts"),
  },
}

/** The values an entry file exports by name, without types. */
const exportedNames = (file: string) =>
  [...readFileSync(file, "utf8").matchAll(/^export \{([^}]*)\}/gm)].flatMap(
    ([, names = ""]) =>
      names
        .split(",")
        .map((name) => name.trim().split(" as ").at(-1)!)
        .filter((name) => name && !name.startsWith("type "))
  )

/** Serves the Fluent Grid under the shadcn Grid's export names, with stand-ins for the missing ones. */
export function fluentGrid(): Plugin {
  return {
    name: "fluent-grid",
    resolveId: (id) => (id in entries ? `\0${id}` : undefined),
    load(id) {
      const entry = entries[id.slice(1)]
      if (!id.startsWith("\0") || !entry) return
      const { shadcn, fluent } = entry
      this.addWatchFile(shadcn)
      if (fluent) this.addWatchFile(fluent)
      const present = new Set(fluent ? exportedNames(fluent) : [])
      return [
        `import { missing } from ${JSON.stringify(path("./missing.ts"))}`,
        fluent ? `export * from ${JSON.stringify(fluent)}` : "",
        ...exportedNames(shadcn)
          .filter((name) => !present.has(name))
          .map((name) => `export const ${name} = missing("${name}")`),
      ].join("\n")
    },
  }
}
