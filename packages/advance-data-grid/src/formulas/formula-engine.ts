import { parseCellAddress, toCellKey, type CellAddress } from "./cell-address"
import {
  compileFormula,
  cycleError,
  evaluateFormula,
  type FormulaFunction,
  type FormulaScope,
} from "./evaluate-formula"
import type { FormulaError } from "./formula-error"
import type { FormulaRange, FormulaValue } from "./formula-value"
import type { FormulaNode } from "./parse-formula"

export type { FormulaFunction } from "./evaluate-formula"

export type CellInput = number | string | boolean | null | undefined

export interface FormulaEngineOptions {
  functions?: Record<string, FormulaFunction>
}

export interface FormulaEngine {
  setCell: (address: string, input: CellInput) => void
  setCells: (cells: Record<string, CellInput>) => void
  getCell: (address: string) => CellInput
  getValue: (address: string) => FormulaValue
  evaluate: (formula: string) => FormulaValue
  registerFunction: (name: string, fn: FormulaFunction) => void
}

interface StoredCell {
  input: CellInput
  formula?: FormulaNode | FormulaError
}

export function isFormula(input: unknown): input is string {
  return typeof input === "string" && input.startsWith("=")
}

function addressOf(address: string): CellAddress {
  const parsed = parseCellAddress(address.trim())
  if (!parsed) throw new Error(`"${address}" is not a cell address like A1`)
  return parsed
}

export function createFormulaEngine(
  options: FormulaEngineOptions = {}
): FormulaEngine {
  const cells = new Map<string, StoredCell>()
  const functions = new Map<string, FormulaFunction>()
  const values = new Map<string, FormulaValue>()
  const evaluating: string[] = []
  const cyclic = new Set<string>()

  function invalidate() {
    values.clear()
    cyclic.clear()
  }

  function setCell(address: string, input: CellInput) {
    const key = toCellKey(addressOf(address))
    if (input === undefined || input === null || input === "") cells.delete(key)
    else
      cells.set(key, {
        input,
        formula: isFormula(input) ? compileFormula(input) : undefined,
      })
    invalidate()
  }

  function cellValue(address: CellAddress): FormulaValue {
    const key = toCellKey(address)
    const cached = values.get(key)
    if (cached !== undefined) return cached
    const cell = cells.get(key)
    if (!cell) return null
    if (cell.formula === undefined) return cell.input ?? null
    const cycleStart = evaluating.indexOf(key)
    if (cycleStart !== -1) {
      for (const member of evaluating.slice(cycleStart)) cyclic.add(member)
      return cycleError()
    }
    evaluating.push(key)
    let value: FormulaValue
    try {
      value = evaluateFormula(cell.formula, scope)
    } finally {
      evaluating.pop()
    }
    if (cyclic.has(key)) value = cycleError()
    values.set(key, value)
    return value
  }

  function rangeValues(start: CellAddress, end: CellAddress): FormulaRange {
    const rows: FormulaRange = []
    for (let row = start.row; row <= end.row; row++) {
      const line: FormulaValue[] = []
      for (let column = start.column; column <= end.column; column++) {
        line.push(cellValue({ row, column }))
      }
      rows.push(line)
    }
    return rows
  }

  const scope: FormulaScope = {
    cell: cellValue,
    range: rangeValues,
    functions,
  }

  for (const [name, fn] of Object.entries(options.functions ?? {})) {
    functions.set(name.toUpperCase(), fn)
  }

  return {
    setCell,
    setCells: (entries) => {
      for (const [address, input] of Object.entries(entries))
        setCell(address, input)
    },
    getCell: (address) =>
      cells.get(toCellKey(addressOf(address)))?.input ?? null,
    getValue: (address) => cellValue(addressOf(address)),
    evaluate: (formula) => evaluateFormula(compileFormula(formula), scope),
    registerFunction: (name, fn) => {
      functions.set(name.toUpperCase(), fn)
      invalidate()
    },
  }
}
