import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { fileURLToPath } from "node:url"
import { beforeAll, expect, test } from "vitest"

const packageDir = fileURLToPath(new URL("../..", import.meta.url))
const consumerDir = fileURLToPath(
  new URL("../../node_modules/.cache/packed-package/", import.meta.url)
)
const installedDir = `${consumerDir}node_modules/@prt-ts/advance-data-grid`

const entryPoints = [
  "",
  "/headless",
  "/excel",
  "/charts",
  "/formulas",
  "/wrangler",
  "/monaco",
  "/fluent",
  "/fluent/wrangler",
]

let packedFiles: string[] = []
let tarball = ""

const importInConsumer = (script: string) =>
  execFileSync("node", ["--input-type=module", "-e", script], {
    cwd: consumerDir,
    encoding: "utf8",
  })

beforeAll(() => {
  rmSync(consumerDir, { recursive: true, force: true })
  mkdirSync(`${consumerDir}node_modules/@prt-ts`, { recursive: true })
  // without it, the package name resolves to this repo's own dist
  writeFileSync(`${consumerDir}package.json`, `{ "private": true }`)
  const [packed] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--pack-destination", consumerDir], {
      cwd: packageDir,
      encoding: "utf8",
    })
  )
  tarball = `${consumerDir}${packed.filename}`
  packedFiles = packed.files.map((file: { path: string }) => file.path)
  execFileSync("tar", ["-xzf", packed.filename], { cwd: consumerDir })
  renameSync(`${consumerDir}package`, installedDir)
})

test("the published package contains only the built output", () => {
  const outsideDist = packedFiles.filter(
    (path) =>
      !path.startsWith("dist/") &&
      !["package.json", "README.md", "LICENSE"].includes(path)
  )

  expect(outsideDist).toEqual([])
  expect(packedFiles).toContain("dist/index.js")
})

test("every entry point imports by package name and ships its types", () => {
  const exported = JSON.parse(
    importInConsumer(`
      const names = ${JSON.stringify(entryPoints)}
      // one at a time: Node 22.14 crashes when recharts' require(esm) races a parallel import
      const modules = []
      for (const name of names) {
        modules.push(await import("@prt-ts/advance-data-grid" + name))
      }
      console.log(JSON.stringify(modules.map((m) => Object.keys(m))))
    `)
  )

  expect(exported[0]).toContain("DataGrid")
  for (const entry of [
    "dist/index",
    "dist/headless/index",
    "dist/excel/index",
    "dist/charts/index",
    "dist/formulas/index",
    "dist/wrangler/index",
    "dist/monaco/index",
    "dist/fluent/index",
    "dist/fluent/wrangler/index",
  ]) {
    expect(packedFiles).toContain(`${entry}.d.ts`)
  }
})

test("theme.css resolves by package name and defines the shadcn tokens", () => {
  const themePath = importInConsumer(
    `console.log(new URL(import.meta.resolve("@prt-ts/advance-data-grid/theme.css")).pathname)`
  ).trim()

  expect(themePath.startsWith(installedDir)).toBe(true)
  const theme = readFileSync(themePath, "utf8")
  expect(theme).toContain("--background:")
  expect(theme).toContain("--primary:")
})

// fails when the script loads a module whose resolved URL or name matches
function runWithout(blocked: RegExp, script: string) {
  const hooks = `
    const blocked = ${blocked}
    export async function resolve(specifier, context, next) {
      if (blocked.test(specifier)) throw new Error(specifier + " was loaded")
      const resolved = await next(specifier, context)
      if (blocked.test(resolved.url)) throw new Error(resolved.url + " was loaded")
      return resolved
    }`
  const register = `
    import { register } from "node:module"
    register(${JSON.stringify(`data:text/javascript,${encodeURIComponent(hooks)}`)})`
  return execFileSync(
    "node",
    [
      "--import",
      `data:text/javascript,${encodeURIComponent(register)}`,
      "--input-type=module",
      "-e",
      script,
    ],
    { cwd: consumerDir, encoding: "utf8", stdio: "pipe" }
  ).trim()
}

test("no entry loads the Monaco editor before Raw JSON is shown", () => {
  expect(
    runWithout(
      /monaco-editor/,
      `
      const wrangler = await import("@prt-ts/advance-data-grid/wrangler")
      const monaco = await import("@prt-ts/advance-data-grid/monaco")
      console.log(typeof wrangler.DataWrangler, typeof monaco.MonacoJsonView)
    `
    )
  ).toBe("function function")
})

test("only calling the Excel export loads exceljs", () => {
  expect(
    runWithout(
      /^exceljs$/,
      `
      const main = await import("@prt-ts/advance-data-grid")
      const excel = await import("@prt-ts/advance-data-grid/excel")
      console.log(typeof main.DataGrid, typeof excel.exportToExcel)
    `
    )
  ).toBe("function function")
  expect(() =>
    runWithout(
      /^exceljs$/,
      `
      const excel = await import("@prt-ts/advance-data-grid/excel")
      await excel.exportToExcel({})
    `
    )
  ).toThrow(/exceljs was loaded/)
})

test("only the /charts entry loads recharts", () => {
  expect(
    runWithout(
      /^recharts$/,
      `
      const main = await import("@prt-ts/advance-data-grid")
      const headless = await import("@prt-ts/advance-data-grid/headless")
      console.log(typeof main.DataGrid, typeof headless.useDataGrid)
    `
    )
  ).toBe("function function")
  expect(() =>
    runWithout(/^recharts$/, `await import("@prt-ts/advance-data-grid/charts")`)
  ).toThrow(/recharts was loaded/)
})

const shadcnSide =
  /^@base-ui\/|^(lucide-react|cn|class-variance-authority|recharts)(\/|$)|advance-data-grid\/dist\/(components|charts|wrangler)\/|dist\/lib\/utils\.js$/

test("the /fluent entries load nothing from the shadcn Grid", () => {
  expect(
    runWithout(
      shadcnSide,
      `
      const fluent = await import("@prt-ts/advance-data-grid/fluent")
      const wrangler = await import("@prt-ts/advance-data-grid/fluent/wrangler")
      console.log(typeof fluent.DataGrid, typeof wrangler.DataWrangler)
    `
    )
  ).toMatch(/^(function|object) function$/)
  expect(() =>
    runWithout(shadcnSide, `await import("@prt-ts/advance-data-grid")`)
  ).toThrow(/was loaded/)
})

test("only the /fluent entries load Fluent UI", () => {
  const others = entryPoints.filter((entry) => !entry.startsWith("/fluent"))
  expect(
    runWithout(
      /^@fluentui\//,
      `
      for (const name of ${JSON.stringify(others)}) {
        await import("@prt-ts/advance-data-grid" + name)
      }
      console.log("loaded")
    `
    )
  ).toBe("loaded")
  expect(() =>
    runWithout(
      /^@fluentui\//,
      `await import("@prt-ts/advance-data-grid/fluent")`
    )
  ).toThrow(/@fluentui\/[\w-]+ was loaded/)
})

test("every entry point has a fallback for moduleResolution node", () => {
  const { exports, typesVersions } = JSON.parse(
    readFileSync(`${installedDir}/package.json`, "utf8")
  )
  const fallbacks = Object.entries(exports as Record<string, string>)
    .filter(([entry, file]) => entry !== "." && file.endsWith(".js"))
    .map(([entry, file]) => [entry.slice(2), [file.replace(/js$/, "d.ts")]])

  expect(typesVersions["*"]).toEqual(Object.fromEntries(fallbacks))
  for (const [file] of Object.values<[string]>(typesVersions["*"])) {
    expect(packedFiles).toContain(file.slice(2))
  }
})

const react18Dir = fileURLToPath(
  new URL("../../../react-18/node_modules/", import.meta.url)
)

test.each([
  { react: 18, moduleResolution: "node" },
  { react: 18, moduleResolution: "bundler" },
  { react: 19, moduleResolution: "node" },
  { react: 19, moduleResolution: "bundler" },
])(
  "types keep the row type on React $react with moduleResolution $moduleResolution",
  ({ react, moduleResolution }) => {
    const types18 = `${react18Dir}@types/`
    copyFileSync(
      new URL("./consumer/consumer.tsx", import.meta.url),
      `${consumerDir}consumer.tsx`
    )
    writeFileSync(
      `${consumerDir}tsconfig.json`,
      JSON.stringify({
        compilerOptions: {
          noEmit: true,
          strict: true,
          skipLibCheck: true,
          moduleResolution,
          module: "esnext",
          target: "es2020",
          lib: ["es2022", "dom"],
          jsx: "react-jsx",
          types: [],
          paths:
            react === 18
              ? {
                  react: [`${types18}react`],
                  "react/*": [`${types18}react/*`],
                  "react-dom": [`${types18}react-dom`],
                }
              : {},
        },
        files: ["consumer.tsx"],
      })
    )
    const tsc = createRequire(import.meta.url).resolve("typescript-5.8/bin/tsc")

    let output: string
    try {
      output = execFileSync("node", [tsc, "--listFiles"], {
        cwd: consumerDir,
        encoding: "utf8",
      })
    } catch (error) {
      output = (error as { stdout: string }).stdout || String(error)
    }
    const lines = output.split("\n")
    expect(lines.filter((line) => /error TS|^Error/.test(line))).toEqual([])
    expect(lines).toContain(`${installedDir}/dist/index.d.ts`)
    const reactTypes = lines.filter((file) =>
      file.endsWith("@types/react/index.d.ts")
    )
    expect(reactTypes).toHaveLength(1)
    expect(reactTypes[0]!.startsWith(react18Dir)).toBe(react === 18)
  }
)

const minimumFluent = {
  "@fluentui/react-components": "9.70.0",
  "@fluentui/react-icons": "2.0.314",
}

test("the peer ranges start at the Fluent versions tested here", () => {
  const { peerDependencies } = JSON.parse(
    readFileSync(`${installedDir}/package.json`, "utf8")
  )
  for (const [name, version] of Object.entries(minimumFluent)) {
    expect(peerDependencies[name].split(" ")[0]).toBe(`>=${version}`)
  }
})

test.each([
  { react: "18.3.1", ui: "no Fluent UI", fluent: {} },
  { react: "19", ui: "no Fluent UI", fluent: {} },
  { react: "18.3.1", ui: "the oldest Fluent UI", fluent: minimumFluent },
  {
    react: "19",
    ui: "the newest Fluent UI",
    fluent: { "@fluentui/react-components": "9", "@fluentui/react-icons": "2" },
  },
])(
  "installs with React $react and $ui without peer dependency conflicts",
  ({ react, fluent }) => {
    // outside the repo, so npm doesn't treat it as part of the workspace
    const project = mkdtempSync(`${tmpdir()}/advance-data-grid-`)
    try {
      writeFileSync(
        `${project}/package.json`,
        JSON.stringify({
          private: true,
          dependencies: {
            react,
            "react-dom": react,
            "@tanstack/react-table": "^9.3.6",
            exceljs: "^4.4.0",
            recharts: "^3",
            ...fluent,
            "@prt-ts/advance-data-grid": `file:${tarball}`,
          },
        })
      )
      execFileSync("npm", ["install", "--package-lock-only", "--no-audit"], {
        cwd: project,
        encoding: "utf8",
        stdio: "pipe",
      })
      const { packages } = JSON.parse(
        readFileSync(`${project}/package-lock.json`, "utf8")
      )
      const installed = packages["node_modules/react"].version as string
      expect(installed.split(".")[0]).toBe(react.split(".")[0])
      expect("node_modules/@fluentui/react-components" in packages).toBe(
        "@fluentui/react-components" in fluent
      )
    } finally {
      rmSync(project, { recursive: true, force: true })
    }
  }
)
