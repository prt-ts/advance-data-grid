// node scripts/docs.mjs          writes docs/reference from the package's source
// node scripts/docs.mjs --check  fails when it is out of date, or an example or link is broken
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const pkg = path.join(root, "packages/advance-data-grid")
const docs = path.join(root, "docs")
const reference = path.join(docs, "reference")
const name = "@prt-ts/advance-data-grid"
const entries = ["", "headless", "excel", "charts", "formulas", "wrangler", "monaco"]
const problems = []

const config = ts.getParsedCommandLineOfConfigFile(
  path.join(pkg, "tsconfig.json"),
  { noEmit: true, incremental: false, noUnusedLocals: false },
  { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
)

const markdownFiles = [
  ...fs
    .readdirSync(docs, { recursive: true })
    .filter((file) => file.endsWith(".md") && !/^(adr|agents)\//.test(file))
    .map((file) => path.join(docs, file)),
  path.join(root, "README.md"),
  path.join(pkg, "README.md"),
]

// every ```tsx block becomes a module next to the package's tests
const examples = new Map()
for (const file of markdownFiles) {
  const text = fs.readFileSync(file, "utf8")
  for (const match of text.matchAll(/^```tsx\n([\s\S]*?)^```/gm)) {
    const code = match[1]
    const line = text.slice(0, match.index).split("\n").length
    const source = code.startsWith("<")
      ? `export const example = (${code})`
      : `${code}\nexport {}`
    examples.set(path.join(pkg, `tests/__docs_${examples.size}.tsx`), {
      where: `${path.relative(root, file)}:${line}`,
      source,
    })
  }
}

const host = ts.createCompilerHost(config.options)
const { readFile, fileExists, getSourceFile } = host
host.fileExists = (file) => examples.has(file) || fileExists(file)
host.readFile = (file) => examples.get(file)?.source ?? readFile(file)
host.getSourceFile = (file, options, ...rest) =>
  examples.has(file)
    ? ts.createSourceFile(file, examples.get(file).source, options, true)
    : getSourceFile.call(host, file, options, ...rest)

const setup = path.join(docs, "examples.d.ts")
const entryFile = (entry) => path.join(pkg, "src", entry, "index.ts")
const program = ts.createProgram(
  [...entries.map(entryFile), setup, ...examples.keys()],
  {
    ...config.options,
    paths: {
      ...config.options.paths,
      react: [path.join(root, "node_modules/@types/react")],
    },
  },
  host
)
const checker = program.getTypeChecker()

for (const file of [setup, ...examples.keys()]) {
  const source = program.getSourceFile(file)
  const diagnostics = [
    ...program.getSyntacticDiagnostics(source),
    ...program.getSemanticDiagnostics(source),
  ]
  for (const { start, messageText } of diagnostics) {
    const { line } = source.getLineAndCharacterOfPosition(start ?? 0)
    problems.push(
      `${examples.get(file)?.where ?? "docs/examples.d.ts"} (line ${line + 1} of the example): ${ts.flattenDiagnosticMessageText(messageText, " ")}`
    )
  }
}

const collapse = (text) => text.replace(/\s+/g, " ").trim()
const cell = (text) => collapse(text).replace(/\|/g, "\\|")
const code = (text) => `\`${cell(text)}\``
const comment = (node) =>
  ts
    .getJSDocCommentsAndTags(node)
    .filter(ts.isJSDoc)
    .map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? "")
    .join(" ")

// state setters all work the same way, so the source doesn't describe each
function about(member) {
  const text = comment(member)
  if (text) return text
  const [, on, key] =
    /^(on|set)([A-Z]\w*?)(?:Change)?$/.exec(member.name.getText()) ?? []
  if (!key || !/(OnChangeFn|Updater)</.test(member.getText())) return ""
  const state = `\`${key[0].toLowerCase()}${key.slice(1)}\``
  return on === "on"
    ? `Receives changes to the ${state} state.`
    : `Sets the ${state} state.`
}

const declarations = new Map()
for (const file of program.getSourceFiles()) {
  if (!file.fileName.startsWith(path.join(pkg, "src"))) continue
  for (const node of file.statements) {
    if (ts.isInterfaceDeclaration(node)) declarations.set(node.name.text, node)
  }
}

function membersTable(members, heading) {
  const lines = [`| ${heading} | Type | What it does |`, "| --- | --- | --- |"]
  for (const member of members) {
    if (!member.name) continue
    const type = member.type
      ? collapse(member.type.getText()).replace(/^\| /, "")
      : ""
    lines.push(
      `| ${code(member.name.getText())} | ${code(type.replace(/\/\*\*.*?\*\/ ?/g, ""))} | ${cell(about(member))} |`
    )
  }
  return lines.join("\n")
}

const titles = {
  CellFlash: "Cell flash",
  CellEditing: "Cell editing",
  EditDraft: "Draft, validation and saving",
  EditHistory: "Undo and redo",
  RowEditing: "Row editing",
  ServerRowModel: "Server Row Model",
  ClientPaging: "Client paging",
  ColumnDataType: "Data types and locale",
  RowSelectAll: "Row selection",
  CellRange: "Cell Ranges",
  SetFilter: "Set Filter",
  GridText: "Text",
  GridDirection: "Direction",
  GridLayout: "Saved layout",
  ColumnFilterUI: "Filter UI",
}
const title = (key) =>
  titles[key] ??
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/ [A-Z]/g, (letter) => letter.toLowerCase())

function featureSections(prefix, heading) {
  return [...declarations]
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, node]) => [title(key.slice(prefix.length)), node])
    .sort(([a], [b]) => a.localeCompare(b, "en"))
    .map(
      ([text, node]) => `## ${text}\n\n${membersTable(node.members, heading)}`
    )
    .join("\n\n")
}

const generated =
  "<!-- Written by scripts/docs.mjs from the source. Run `npm run docs` to update it. -->"
const page = (heading, intro, body) =>
  `# ${heading}\n\n${generated}\n\n${intro}\n\n${body}\n`

const tanstack =
  "[TanStack Table v9](https://tanstack.com/table/latest/docs/overview)"

function ownProps(file, type) {
  const source = program.getSourceFile(
    path.join(pkg, "src/components/data-grid", file)
  )
  const members = []
  for (const node of source.statements) {
    const matches =
      (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) &&
      node.name.text === type
    if (!matches) continue
    const visit = (child) => {
      if (ts.isPropertySignature(child)) members.push(child)
      else if (!ts.isTypeReferenceNode(child)) ts.forEachChild(child, visit)
    }
    ts.forEachChild(node, visit)
  }
  return members
}
const rootProps = ownProps("data-grid-root.tsx", "DataGridRootProps").filter(
  (member) =>
    /^(rowHeight|estimated|headerHeight|animate|striped)/.test(
      member.name.getText()
    )
)

const describeSymbol = (symbol) =>
  collapse(ts.displayPartsToString(symbol.getDocumentationComment(checker)))

function exportTables() {
  const seen = new Set()
  return entries
    .filter((entry) => entry !== "headless")
    .concat("headless")
    .map((entry) => {
      const module = checker.getSymbolAtLocation(
        program.getSourceFile(entryFile(entry))
      )
      const groups = { Components: [], "Functions and values": [], Types: [] }
      for (const symbol of checker.getExportsOfModule(module)) {
        if (entry === "headless" && seen.has(symbol.name)) continue
        seen.add(symbol.name)
        const target =
          symbol.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol)
            : symbol
        const isValue = target.flags & ts.SymbolFlags.Value
        const signature =
          isValue &&
          checker
            .getTypeOfSymbolAtLocation(target, target.valueDeclaration)
            .getCallSignatures()[0]
        const component =
          signature && /^[A-Z]/.test(symbol.name) && entry !== "formulas"
        const parameters = signature
          ? `(${signature.parameters.map((p) => p.name.replace(/^__\d+$/, "options")).join(", ")})`
          : ""
        groups[
          component ? "Components" : isValue ? "Functions and values" : "Types"
        ].push([
          component
            ? `<${symbol.name}>`
            : `${symbol.name}${isValue ? parameters : ""}`,
          describeSymbol(target),
        ])
      }
      const body = Object.entries(groups)
        .filter(([, rows]) => rows.length)
        .map(([heading, rows]) => {
          rows.sort(([a], [b]) => a.localeCompare(b, "en"))
          const table = [
            "| Name | What it is |",
            "| --- | --- |",
            ...rows.map(
              ([text, about]) => `| ${code(text)} | ${cell(about)} |`
            ),
          ].join("\n")
          return heading === "Types"
            ? `<details>\n<summary>Types (${rows.length})</summary>\n\n${rows.map(([text]) => code(text)).join(", ")}\n\n</details>`
            : `### ${heading}\n\n${table}`
        })
        .join("\n\n")
      const note =
        entry === "headless"
          ? "This entry has the hooks, functions and types without any components. Most are also in the main entry. These are only here:\n\n"
          : ""
      return `## ${entry ? `${name}/${entry}` : name}\n\n${note}${body}`
    })
    .join("\n\n")
}

const pages = {
  "grid-props.md": page(
    "Grid props",
    `Everything \`<DataGrid>\` accepts. \`useDataGrid\` takes the same options, without the ones under [Layout and add-ons](#layout-and-add-ons).\n\nThe Grid also accepts the table options of ${tanstack}, such as \`state\`, \`initialState\`, \`getRowId\`, \`getSubRows\`, \`enableRowSelection\` and every \`on…Change\`.`,
    `## Layout and add-ons\n\n${membersTable([...ownProps("data-grid.tsx", "DataGridProps"), ...ownProps("data-grid-body.tsx", "DataGridBodyProps").filter((member) => member.name.getText() === "emptyState"), ...rootProps], "Prop")}\n\n${featureSections("TableOptions_", "Prop")}`
  ),
  "column-options.md": page(
    "Column options",
    `What a column definition accepts on top of the column options of ${tanstack}, such as \`accessorKey\`, \`accessorFn\`, \`id\`, \`header\`, \`cell\`, \`size\`, \`enableSorting\`, \`enableHiding\`, \`aggregationFn\`, \`spanRows\` and \`spanColumns\`.\n\nSee [Columns](../guides/columns.md) for how to use them.`,
    featureSections("ColumnDef_", "Option")
  ),
  "grid-methods.md": page(
    "Grid methods",
    `What you can call on the Grid that \`useDataGrid\` returns, on top of the methods of ${tanstack}. \`cell.table\`, \`row.table\` and \`column.table\` are the same Grid.\n\nSee [Call the Grid from code](../guides/custom-layout.md#call-the-grid-from-code) for how to get one.`,
    featureSections("Table_", "Method")
  ),
  "exports.md": page(
    "Exports",
    `Every public export of \`${name}\`, by entry.`,
    exportTables()
  ),
}

const check = process.argv.includes("--check")
fs.mkdirSync(reference, { recursive: true })
for (const [file, text] of Object.entries(pages)) {
  const target = path.join(reference, file)
  if (!check) fs.writeFileSync(target, text)
  else if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== text) {
    problems.push(`docs/reference/${file} is out of date: run "npm run docs"`)
  }
}

function anchors(file) {
  const text = fs.readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "")
  return new Set(
    [...text.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) =>
      heading
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, "")
        .replace(/\s/g, "-")
    )
  )
}
const pagesNow = check
  ? markdownFiles
  : [
      ...new Set([
        ...markdownFiles,
        ...Object.keys(pages).map((file) => path.join(reference, file)),
      ]),
    ]
for (const file of pagesNow) {
  const text = fs.readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "")
  for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/.test(link)) continue
    const [target, anchor] = link.split("#")
    const to = target ? path.resolve(path.dirname(file), target) : file
    const broken =
      !fs.existsSync(to) ||
      (anchor && to.endsWith(".md") && !anchors(to).has(anchor))
    if (broken)
      problems.push(`${path.relative(root, file)}: broken link ${link}`)
  }
}

if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(
  `docs: ${examples.size} examples and ${pagesNow.length} pages are fine`
)
