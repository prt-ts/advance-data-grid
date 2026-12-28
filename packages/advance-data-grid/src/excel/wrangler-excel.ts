import type { CellValue } from "exceljs"

import { loadExcelJs, saveExcel } from "@/excel/excel-export"
import { wallClock } from "@/headless/excel-sheet"
import { columnNames } from "@/shared/wrangler/csv"
import {
  hasTime,
  isNested,
  valueText,
  type WranglerColumnInput,
  type WranglerRecord,
} from "@/shared/wrangler/table"
import type { WranglerSheetTable } from "@/shared/wrangler/use-data-wrangler"

// Excel has no time zones: a date is the wall-clock time the sheet shows.
const localTime = (date: Date) =>
  new Date(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
    date.getUTCMilliseconds()
  )

function readValue(value: CellValue): unknown {
  if (value === null || value === undefined || value === "") return null
  if (value instanceof Date) return localTime(value)
  if (typeof value !== "object") return value
  if ("richText" in value) {
    return value.richText.map((part) => part.text).join("")
  }
  if ("text" in value) return readValue(value.text)
  if ("result" in value) return readValue(value.result)
  // an error such as #N/A, or a formula that was never worked out
  return null
}

/**
 * Reads an .xlsx file into `sheets` for `<DataWrangler>`: one for every worksheet that isn't empty.
 * The first filled row holds the column names; empty rows between the others are kept, and formulas give their last result.
 */
export async function parseExcel(
  file: Blob | ArrayBuffer
): Promise<
  { name: string; data: WranglerRecord[]; columns: WranglerColumnInput[] }[]
> {
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(
    file instanceof Blob ? await file.arrayBuffer() : file
  )
  return workbook.worksheets.flatMap((sheet) => {
    const filled = new Map<number, unknown[]>()
    sheet.eachRow((row, number) => {
      const values: unknown[] = []
      row.eachCell((cell, column) => {
        // only the first cell of merged ones holds the value
        values[column - 1] = cell.isMerged
          ? cell.address === cell.master.address
            ? readValue(cell.value)
            : null
          : readValue(cell.value)
      })
      if (values.some((value) => value !== null && value !== undefined)) {
        filled.set(number, values)
      }
    })
    const numbers = [...filled.keys()]
    const [first] = numbers
    if (first === undefined) return []
    const header = filled.get(first)!
    const body = Array.from(
      { length: numbers.at(-1)! - first },
      (_, index) => filled.get(first + 1 + index) ?? []
    )
    const width = [...filled.values()].reduce(
      (most, row) => Math.max(most, row.length),
      0
    )
    const names = columnNames(
      Array.from({ length: width }, (_, index) => {
        const label = header[index]
        return label === null || label === undefined ? "" : String(label)
      })
    )
    return [
      {
        name: sheet.name,
        columns: names.map((name) => ({ name })),
        data: body.map((row) =>
          Object.fromEntries(
            names.map((name, index) => [name, row[index] ?? null])
          )
        ),
      },
    ]
  })
}

/** A name Excel accepts that no other sheet has. */
function sheetName(name: string, taken: Set<string>) {
  const clean = name.replace(/[\\/?*[\]:]/g, "_").replace(/^'/, "_")
  // cut first: a quote may not come last
  let unique = clean.slice(0, 31).replace(/'$/, "_") || "Sheet"
  // Excel keeps this name for itself
  if (unique.toLowerCase() === "history") unique += "_"
  for (let copy = 2; taken.has(unique.toLowerCase()); copy++) {
    const ending = ` ${copy}`
    unique = clean.slice(0, 31 - ending.length) + ending
  }
  taken.add(unique.toLowerCase())
  return unique
}

const dateFormat = (timed: boolean) =>
  timed ? "yyyy-mm-dd hh:mm:ss" : "yyyy-mm-dd"

/** Writes the sheets as one .xlsx file, with real numbers and dates. */
export async function wranglerExcel(
  sheets: readonly WranglerSheetTable[]
): Promise<Uint8Array<ArrayBuffer>> {
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  const taken = new Set<string>()
  for (const { name, table } of sheets) {
    const sheet = workbook.addWorksheet(sheetName(name, taken), {
      views: [{ state: "frozen", ySplit: 1 }],
    })
    sheet.addRow(table.columns.map((column) => column.name)).font = {
      bold: true,
    }
    table.rowIds.forEach((_, index) => {
      const row = sheet.addRow(
        table.columns.map(({ values }) => {
          const value = values[index]
          if (value instanceof Date) return wallClock(value)
          // Excel has no objects or lists
          if (isNested(value)) return valueText(value)
          // Excel has no infinity
          return typeof value === "number" && !Number.isFinite(value)
            ? null
            : value
        })
      )
      // a date column sets its format below; a mixed one needs it per cell
      table.columns.forEach(({ type, values }, column) => {
        const value = values[index]
        if (type === "text" && value instanceof Date) {
          row.getCell(column + 1).numFmt = dateFormat(hasTime(value))
        }
      })
    })
    table.columns.forEach(({ name: header, type, values }, index) => {
      const column = sheet.getColumn(index + 1)
      column.width = Math.min(40, Math.max(12, header.length + 2))
      if (type === "date") {
        const timed = values.some((value) => value && hasTime(value as Date))
        column.numFmt = dateFormat(timed)
      }
    })
  }
  return new Uint8Array(await workbook.xlsx.writeBuffer())
}

/** Saves the sheets as an .xlsx file; pass it as the `excel` prop of `<DataWrangler>`. */
export async function downloadWranglerExcel(
  sheets: readonly WranglerSheetTable[],
  { fileName = "cleaned.xlsx" }: { fileName?: string } = {}
): Promise<void> {
  saveExcel(await wranglerExcel(sheets), fileName)
}
