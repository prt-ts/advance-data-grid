import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs"
import { createRequire } from "node:module"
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
]

let packedFiles: string[] = []

const importInConsumer = (script: string) =>
  execFileSync("node", ["--input-type=module", "-e", script], {
    cwd: consumerDir,
    encoding: "utf8",
  })

beforeAll(() => {
  rmSync(consumerDir, { recursive: true, force: true })
  mkdirSync(`${consumerDir}node_modules/@prt-ts`, { recursive: true })
  const [packed] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--pack-destination", consumerDir], {
      cwd: packageDir,
      encoding: "utf8",
    })
  )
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

test("only calling the Excel export loads exceljs", () => {
  const blockExcelJs = `data:text/javascript,${encodeURIComponent(`
    import { register } from "node:module"
    register("data:text/javascript," + encodeURIComponent(
      "export async function resolve(specifier, context, next) {" +
      "  if (specifier === 'exceljs') throw new Error('exceljs was loaded');" +
      "  return next(specifier, context) }"
    ))
  `)}`
  const run = (script: string) =>
    execFileSync(
      "node",
      ["--import", blockExcelJs, "--input-type=module", "-e", script],
      { cwd: consumerDir, encoding: "utf8", stdio: "pipe" }
    )

  expect(
    run(`
      const main = await import("@prt-ts/advance-data-grid")
      const excel = await import("@prt-ts/advance-data-grid/excel")
      console.log(typeof main.DataGrid, typeof excel.exportToExcel)
    `).trim()
  ).toBe("function function")
  expect(() =>
    run(`
      const excel = await import("@prt-ts/advance-data-grid/excel")
      await excel.exportToExcel({})
    `)
  ).toThrow(/exceljs was loaded/)
})

test("only the /charts entry loads recharts", () => {
  const blockRecharts = `data:text/javascript,${encodeURIComponent(`
    import { register } from "node:module"
    register("data:text/javascript," + encodeURIComponent(
      "export async function resolve(specifier, context, next) {" +
      "  if (specifier === 'recharts') throw new Error('recharts was loaded');" +
      "  return next(specifier, context) }"
    ))
  `)}`
  const run = (script: string) =>
    execFileSync(
      "node",
      ["--import", blockRecharts, "--input-type=module", "-e", script],
      { cwd: consumerDir, encoding: "utf8", stdio: "pipe" }
    )

  expect(
    run(`
      const main = await import("@prt-ts/advance-data-grid")
      const headless = await import("@prt-ts/advance-data-grid/headless")
      console.log(typeof main.DataGrid, typeof headless.useDataGrid)
    `).trim()
  ).toBe("function function")
  expect(() => run(`await import("@prt-ts/advance-data-grid/charts")`)).toThrow(
    /recharts was loaded/
  )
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

test.each(["node", "bundler"])(
  "types resolve and keep the row type with moduleResolution %s",
  (moduleResolution) => {
    copyFileSync(
      new URL("./consumer/consumer.tsx", import.meta.url),
      `${consumerDir}consumer.tsx`
    )
    const tsc = createRequire(import.meta.url).resolve("typescript-5.8/bin/tsc")
    const options = {
      moduleResolution,
      module: "esnext",
      target: "es2020",
      lib: "es2022,dom",
      jsx: "react-jsx",
      types: "react",
    }
    const args = Object.entries(options).flatMap(([k, v]) => [`--${k}`, v])
    const flags = ["--noEmit", "--strict", "--skipLibCheck"]

    let errors = ""
    try {
      execFileSync("node", [tsc, ...flags, ...args, "consumer.tsx"], {
        cwd: consumerDir,
        encoding: "utf8",
      })
    } catch (error) {
      errors = (error as { stdout: string }).stdout || String(error)
    }
    expect(errors).toBe("")
  }
)
