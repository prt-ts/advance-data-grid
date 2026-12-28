import { csvField } from "@/headless/csv-export"
import {
  dateText,
  parseNumber,
  valueText,
  type WranglerColumnInput,
  type WranglerRecord,
  type WranglerTable,
} from "@/shared/wrangler/table"

function splitCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false
  // tells an empty value, `""`, from a blank line
  let hasQuotes = false
  const endRow = () => {
    row.push(field)
    // a blank line is no row
    if (row.length > 1 || field !== "" || hasQuotes) rows.push(row)
    hasQuotes = false
    row = []
    field = ""
  }
  for (
    let index = text.charCodeAt(0) === 0xfeff ? 1 : 0;
    index < text.length;
    index++
  ) {
    const char = text[index]!
    if (quoted) {
      if (char !== '"') field += char
      else if (text[index + 1] === '"') {
        field += '"'
        index++
      } else quoted = false
    } else if (char === '"' && field === "") {
      quoted = true
      hasQuotes = true
    } else if (char === delimiter) {
      row.push(field)
      field = ""
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index++
      endRow()
    } else field += char
  }
  endRow()
  return rows
}

/** Names for the columns under these headers, like pandas: a repeated one gets a number, a blank one its place. */
export function columnNames(headers: readonly string[]): string[] {
  const names = new Set<string>()
  headers.forEach((label, index) => {
    const base = label || `Unnamed: ${index}`
    let name = base
    for (let copy = 1; names.has(name); copy++) name = `${base}.${copy}`
    names.add(name)
  })
  return [...names]
}

/**
 * Reads CSV text with a header row into `data` and `columns` for `<DataWrangler>`.
 * Like pandas' `read_csv`, empty fields are missing and dates stay text until you change the column's type.
 */
export function parseCsv(
  text: string,
  { delimiter = "," }: { delimiter?: string } = {}
): { data: WranglerRecord[]; columns: WranglerColumnInput[] } {
  const [header = [], ...rows] = splitCsv(text, delimiter)
  // a row longer than the header has fields too
  const width = rows.reduce(
    (most, row) => Math.max(most, row.length),
    header.length
  )
  const names = columnNames(
    Array.from({ length: width }, (_, index) => header[index] ?? "")
  )
  const parsed = names.map((name, index) => {
    const fields = rows.map((row) => row[index] || null)
    const filled = fields.filter((field) => field !== null)
    if (filled.length && filled.every((field) => parseNumber(field) !== null)) {
      return {
        name,
        type: "number" as const,
        values: fields.map((field) => field && parseNumber(field)),
      }
    }
    if (
      filled.length &&
      filled.every((field) => /^(true|false)$/i.test(field))
    ) {
      return {
        name,
        type: "boolean" as const,
        values: fields.map((field) => field && field.toLowerCase() === "true"),
      }
    }
    return { name, type: "text" as const, values: fields }
  })
  return {
    columns: parsed.map(({ name, type }) => ({ name, type })),
    data: rows.map((_, index) =>
      Object.fromEntries(
        parsed.map(({ name, values }) => [name, values[index]])
      )
    ),
  }
}

/** The table as CSV; text that a spreadsheet would run as a formula is prefixed with `'`, as in the grid's export. */
export function wranglerCsv(
  table: WranglerTable,
  { escapeFormulas = true }: { escapeFormulas?: boolean } = {}
): string {
  const lines = [
    table.columns.map((column) => csvField(column.name, ",", escapeFormulas)),
    ...table.rowIds.map((_, index) =>
      table.columns.map(({ values }) =>
        csvField(
          valueText(values[index], true),
          ",",
          escapeFormulas && typeof values[index] === "string"
        )
      )
    ),
  ]
  // a blank line would not be read back as a row
  return lines.map((line) => line.join(",") || '""').join("\r\n")
}

/** The table as a JSON array of rows, dates written like in the CSV. `limit` keeps the first rows only. */
export function wranglerJson(
  table: WranglerTable,
  { limit = Infinity }: { limit?: number } = {}
): string {
  const rows = table.rowIds.slice(0, limit).map((_, index) =>
    Object.fromEntries(
      table.columns.map(({ name, values }) => {
        const value = values[index]
        return [name, value instanceof Date ? dateText(value, true) : value]
      })
    )
  )
  return JSON.stringify(rows, null, 2)
}
