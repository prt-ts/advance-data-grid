import type { RowData } from "@tanstack/react-table"

import type { DataGridFormulas } from "@/headless/cell-formula-feature"
import type { GridCell, GridColumn, GridRow } from "@/headless/features"
import { parseCellAddress, type CellAddress } from "./cell-address"
import {
  compileFormula,
  cycleError,
  evaluateFormula,
  type CallNode,
  type FormulaFunction,
  type FormulaScope,
} from "./evaluate-formula"
import { FormulaError } from "./formula-error"
import type {
  FormulaArgument,
  FormulaRange,
  FormulaValue,
} from "./formula-value"
import {
  parseFormula,
  tokenize,
  type FormulaNode,
  type Token,
} from "./parse-formula"

export interface GridFormulasOptions {
  /** Custom functions by name, callable from every formula in the Grid. */
  functions?: Record<string, FormulaFunction>
}

type Grid = GridCell<RowData>["table"]

// What A1 references mean right now: rows and data columns in display order.
interface Sheet {
  rows: GridRow<RowData>[]
  columns: GridColumn<RowData>[]
  rowIndex: Map<string, number>
  columnIndex: Map<string, number>
  values: Map<string, FormulaValue>
  evaluating: string[]
  cyclic: Set<string>
  deps: unknown[]
}

interface Reference {
  columnIds: string[]
  rowIds: string[]
}

const referenceError = () =>
  new FormulaError("#REF!", "The formula refers to a cell that does not exist")

function displayColumns(grid: Grid) {
  return [
    ...grid.getStartVisibleLeafColumns(),
    ...grid.getCenterVisibleLeafColumns(),
    ...grid.getEndVisibleLeafColumns(),
  ].filter((column) => column.accessorFn)
}

function columnLetters(index: number) {
  let letters = ""
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters
  }
  return letters
}

const quote = (id: string) => `"${id.replaceAll('"', '""')}"`

function longHand({ columnIds, rowIds }: Reference) {
  const spec = (name: string, ids: string[]) =>
    ids.length === 1
      ? `${name}(${quote(ids[0]!)})`
      : `${name}S(${ids.map(quote).join(",")})`
  return `REF(${spec("COLUMN", columnIds)},${spec("ROW", rowIds)})`
}

function readIds(node: FormulaNode | undefined, name: string) {
  if (node?.type !== "call") return undefined
  if (node.name !== name && node.name !== `${name}S`) return undefined
  const ids: string[] = []
  for (const arg of node.args) {
    if (arg.type !== "literal" || typeof arg.value === "boolean")
      return undefined
    ids.push(String(arg.value))
  }
  return ids.length > 0 ? ids : undefined
}

/** Reads `REF(COLUMN("price"),ROW("r1"))` or `REF(COLUMNS(...),ROWS(...))`. */
function readReference(node: CallNode): Reference | undefined {
  const columnIds = readIds(node.args[0], "COLUMN")
  const rowIds = readIds(node.args[1], "ROW")
  if (node.args.length !== 2 || !columnIds || !rowIds) return undefined
  return { columnIds, rowIds }
}

function closingParen(tokens: Token[], open: number) {
  let depth = 0
  for (let i = open; i < tokens.length; i++) {
    const token = tokens[i]!
    if (token.type !== "operator") continue
    if (token.value === "(") depth++
    else if (token.value === ")" && --depth === 0) return i
  }
  return -1
}

interface Replacement {
  start: number
  end: number
  text: string
}

function rewrite(formula: string, find: (body: string) => Replacement[]) {
  const body = formula.replace(/^\s*=/, "")
  const prefix = formula.slice(0, formula.length - body.length)
  let replacements: Replacement[]
  try {
    replacements = find(body)
  } catch {
    return formula
  }
  let result = ""
  let last = 0
  for (const { start, end, text } of replacements) {
    result += body.slice(last, start) + text
    last = end
  }
  return prefix + result + body.slice(last)
}

function toFormulaValue(raw: unknown): FormulaValue {
  if (raw === null || raw === undefined) return null
  if (
    typeof raw === "number" ||
    typeof raw === "string" ||
    typeof raw === "boolean"
  ) {
    return raw
  }
  if (raw instanceof Date) return raw.getTime()
  return String(raw)
}

/** Formulas for a Grid: pass the result as the `formulas` option and set `enableFormulas` on columns. */
export function createGridFormulas(
  options: GridFormulasOptions = {}
): DataGridFormulas {
  const functions = new Map<string, FormulaFunction>()
  for (const [name, fn] of Object.entries(options.functions ?? {})) {
    functions.set(name.toUpperCase(), fn)
  }
  const compiled = new Map<string, FormulaNode | FormulaError>()
  const sheets = new WeakMap<Grid, Sheet>()

  function compile(formula: string) {
    let node = compiled.get(formula)
    if (!node) {
      if (compiled.size > 10_000) compiled.clear()
      node = compileFormula(formula)
      compiled.set(formula, node)
    }
    return node
  }

  function sheetOf(grid: Grid): Sheet {
    const rows = grid.getRowsInDisplayOrder()
    const columns = displayColumns(grid)
    const deps = [grid.getCoreRowModel(), rows, ...columns]
    const previous = sheets.get(grid)
    if (
      previous &&
      previous.deps.length === deps.length &&
      previous.deps.every((dep, i) => dep === deps[i])
    ) {
      return previous
    }
    const sheet: Sheet = {
      rows,
      columns,
      rowIndex: new Map(rows.map((row, index) => [row.id, index])),
      columnIndex: new Map(columns.map((column, index) => [column.id, index])),
      values: new Map(),
      evaluating: [],
      cyclic: new Set(),
      deps,
    }
    sheets.set(grid, sheet)
    return sheet
  }

  function findRow(grid: Grid, rowId: string) {
    try {
      return grid.getRow(rowId, true)
    } catch {
      return undefined
    }
  }

  function cellValue(
    grid: Grid,
    sheet: Sheet,
    rowId: string,
    columnId: string
  ): FormulaValue {
    const key = JSON.stringify([rowId, columnId])
    const cached = sheet.values.get(key)
    if (cached !== undefined) return cached
    const row = findRow(grid, rowId)
    const column = grid.getAllFlatColumnsById()[columnId]
    if (!row || !column?.accessorFn) return referenceError()
    const raw = row.getValue(columnId)
    if (
      !(typeof raw === "string" && raw.startsWith("=")) ||
      !column.getCanUseFormulas()
    ) {
      return toFormulaValue(raw)
    }
    const cycleStart = sheet.evaluating.indexOf(key)
    if (cycleStart !== -1) {
      for (const member of sheet.evaluating.slice(cycleStart))
        sheet.cyclic.add(member)
      return cycleError()
    }
    sheet.evaluating.push(key)
    let value: FormulaValue
    try {
      value = evaluateFormula(compile(raw), scopeOf(grid, sheet))
    } finally {
      sheet.evaluating.pop()
    }
    if (sheet.cyclic.has(key)) value = cycleError()
    sheet.values.set(key, value)
    return value
  }

  function scopeOf(grid: Grid, sheet: Sheet): FormulaScope {
    const at = (rowIndex: number, columnIndex: number) => {
      const row = sheet.rows[rowIndex]
      const column = sheet.columns[columnIndex]
      return row && column
        ? cellValue(grid, sheet, row.id, column.id)
        : referenceError()
    }
    const block = (reference: Reference): FormulaRange =>
      reference.rowIds.map((rowId) =>
        reference.columnIds.map((columnId) =>
          cellValue(grid, sheet, rowId, columnId)
        )
      )
    return {
      functions,
      cell: (address) => at(address.row, address.column),
      range: (start, end) => {
        const rows: FormulaRange = []
        for (let row = start.row; row <= end.row; row++) {
          const line: FormulaValue[] = []
          for (let column = start.column; column <= end.column; column++) {
            line.push(at(row, column))
          }
          rows.push(line)
        }
        return rows
      },
      reference: (node): FormulaArgument | undefined => {
        if (node.name !== "REF") return undefined
        const reference = readReference(node)
        if (!reference) return referenceError()
        const values = block(reference)
        return values.length === 1 && values[0]!.length === 1
          ? values[0]![0]!
          : values
      },
    }
  }

  // A1 text → long-hand references to the rows and columns on screen.
  function toStored(cell: GridCell<RowData>, formula: string) {
    const sheet = sheetOf(cell.table)
    return rewrite(formula, (body) => {
      const tokens = tokenize(body)
      const replacements: Replacement[] = []
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i]!
        const next = tokens[i + 1]
        if (token.type !== "word") continue
        if (next?.type === "operator" && next.value === "(") continue
        const start = parseCellAddress(token.value)
        if (!start) continue
        let end: CellAddress = start
        let endToken = token
        const after = tokens[i + 2]
        if (
          next?.type === "operator" &&
          next.value === ":" &&
          after?.type === "word"
        ) {
          const address = parseCellAddress(after.value)
          if (address) {
            end = address
            endToken = after
            i += 2
          }
        }
        const rows = sheet.rows.slice(
          Math.min(start.row, end.row),
          Math.max(start.row, end.row) + 1
        )
        const columns = sheet.columns.slice(
          Math.min(start.column, end.column),
          Math.max(start.column, end.column) + 1
        )
        const expected =
          (Math.abs(end.row - start.row) + 1) *
          (Math.abs(end.column - start.column) + 1)
        if (rows.length * columns.length !== expected) continue
        replacements.push({
          start: token.start,
          end: endToken.end,
          text: longHand({
            columnIds: columns.map((column) => column.id),
            rowIds: rows.map((row) => row.id),
          }),
        })
      }
      return replacements
    })
  }

  function contiguous(indexes: (number | undefined)[]) {
    if (indexes.some((index) => index === undefined)) return undefined
    const sorted = [...(indexes as number[])].sort((a, b) => a - b)
    const first = sorted[0]!
    const last = sorted[sorted.length - 1]!
    if (new Set(sorted).size !== sorted.length) return undefined
    return last - first + 1 === sorted.length ? { first, last } : undefined
  }

  // long-hand references → A1 where the referenced cells are on screen in one block
  function toEditText(cell: GridCell<RowData>, formula: string) {
    const sheet = sheetOf(cell.table)
    return rewrite(formula, (body) => {
      const tokens = tokenize(body)
      const replacements: Replacement[] = []
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i]!
        const next = tokens[i + 1]
        if (token.type !== "word" || token.value.toUpperCase() !== "REF")
          continue
        if (next?.type !== "operator" || next.value !== "(") continue
        const close = closingParen(tokens, i + 1)
        if (close === -1) break
        const end = tokens[close]!.end
        const node = parseFormula(body.slice(token.start, end))
        const reference = node.type === "call" && readReference(node)
        if (!reference) continue
        const rows = contiguous(
          reference.rowIds.map((id) => sheet.rowIndex.get(id))
        )
        const columns = contiguous(
          reference.columnIds.map((id) => sheet.columnIndex.get(id))
        )
        if (!rows || !columns) continue
        const startText = `${columnLetters(columns.first)}${rows.first + 1}`
        const endText = `${columnLetters(columns.last)}${rows.last + 1}`
        replacements.push({
          start: token.start,
          end,
          text: startText === endText ? startText : `${startText}:${endText}`,
        })
        i = close
      }
      return replacements
    })
  }

  return {
    evaluate: (cell) => {
      const sheet = sheetOf(cell.table)
      return cellValue(cell.table, sheet, cell.row.id, cell.column.id)
    },
    toEditText,
    toStored,
  }
}
