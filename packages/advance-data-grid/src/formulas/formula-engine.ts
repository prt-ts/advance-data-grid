import { builtInFunctions } from "./built-in-functions"
import { parseCellAddress, toCellKey, type CellAddress } from "./cell-address"
import { FormulaError } from "./formula-error"
import {
  compareValues,
  finiteOrError,
  isRange,
  toNumber,
  toText,
  type FormulaArgument,
  type FormulaRange,
  type FormulaValue,
} from "./formula-value"
import { parseFormula, type FormulaNode } from "./parse-formula"

export type CellInput = number | string | boolean | null | undefined

export type FormulaFunction = (...args: FormulaArgument[]) => FormulaValue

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

export function isFormula(input: CellInput): input is string {
  return typeof input === "string" && input.startsWith("=")
}

function addressOf(address: string): CellAddress {
  const parsed = parseCellAddress(address.trim())
  if (!parsed) throw new Error(`"${address}" is not a cell address like A1`)
  return parsed
}

function compile(formula: string): FormulaNode | FormulaError {
  try {
    return parseFormula(formula)
  } catch (error) {
    if (error instanceof FormulaError) return error
    throw error
  }
}

const cycleError = () =>
  new FormulaError("#CYCLE!", "The formula refers back to its own cell")

export function createFormulaEngine(
  options: FormulaEngineOptions = {}
): FormulaEngine {
  const cells = new Map<string, StoredCell>()
  const customFunctions = new Map<string, FormulaFunction>()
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
        formula: isFormula(input) ? compile(input) : undefined,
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
      value = run(cell.formula)
    } finally {
      evaluating.pop()
    }
    if (cyclic.has(key)) value = cycleError()
    values.set(key, value)
    return value
  }

  function run(formula: FormulaNode | FormulaError): FormulaValue {
    if (formula instanceof FormulaError) return formula
    const result = evaluateNode(formula)
    if (isRange(result)) {
      return new FormulaError(
        "#VALUE!",
        "A range can only be used inside a function"
      )
    }
    return result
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

  function scalar(node: FormulaNode): FormulaValue {
    const result = evaluateNode(node)
    return isRange(result)
      ? new FormulaError(
          "#VALUE!",
          "A range can only be used inside a function"
        )
      : result
  }

  function evaluateNode(node: FormulaNode): FormulaArgument {
    switch (node.type) {
      case "literal":
        return node.value
      case "cell":
        return cellValue(node.address)
      case "range":
        return rangeValues(node.start, node.end)
      case "name":
        return new FormulaError("#NAME?", `Unknown name "${node.name}"`)
      case "negate": {
        const number = toNumber(scalar(node.operand))
        return number instanceof FormulaError ? number : -number
      }
      case "percent": {
        const number = toNumber(scalar(node.operand))
        return number instanceof FormulaError ? number : number / 100
      }
      case "binary":
        return binary(node.operator, scalar(node.left), scalar(node.right))
      case "call":
        return call(node.name, node.args)
    }
  }

  function binary(
    operator: string,
    left: FormulaValue,
    right: FormulaValue
  ): FormulaValue {
    if (left instanceof FormulaError) return left
    if (right instanceof FormulaError) return right
    if (operator === "&")
      return `${toText(left) as string}${toText(right) as string}`
    if (["=", "<>", "<", ">", "<=", ">="].includes(operator)) {
      const order = compareValues(left, right)
      switch (operator) {
        case "=":
          return order === 0
        case "<>":
          return order !== 0
        case "<":
          return order < 0
        case ">":
          return order > 0
        case "<=":
          return order <= 0
        default:
          return order >= 0
      }
    }
    const a = toNumber(left)
    if (a instanceof FormulaError) return a
    const b = toNumber(right)
    if (b instanceof FormulaError) return b
    switch (operator) {
      case "+":
        return a + b
      case "-":
        return a - b
      case "*":
        return a * b
      case "/":
        return b === 0 ? new FormulaError("#DIV/0!", "Division by zero") : a / b
      default:
        return finiteOrError(a ** b)
    }
  }

  function call(name: string, argNodes: FormulaNode[]): FormulaValue {
    const custom = customFunctions.get(name)
    if (custom) {
      const args = argNodes.map(evaluateNode)
      const error = args
        .flatMap((arg) => (isRange(arg) ? arg.flat() : [arg]))
        .find((value) => value instanceof FormulaError)
      if (error) return error
      try {
        return normalize(custom(...args))
      } catch (thrown) {
        return new FormulaError(
          "#VALUE!",
          thrown instanceof Error ? thrown.message : `${name} failed`
        )
      }
    }
    const builtIn = builtInFunctions[name]
    if (!builtIn)
      return new FormulaError("#NAME?", `Unknown function "${name}"`)
    if (
      argNodes.length < builtIn.minArgs ||
      argNodes.length > (builtIn.maxArgs ?? Infinity)
    ) {
      return new FormulaError("#N/A", `Wrong number of arguments to ${name}`)
    }
    const args = argNodes.map((node) =>
      builtIn.takesReferences && node.type === "cell"
        ? rangeValues(node.address, node.address)
        : evaluateNode(node)
    )
    return builtIn.call(args)
  }

  function normalize(value: FormulaValue | undefined): FormulaValue {
    if (value === undefined) return null
    if (typeof value === "number") return finiteOrError(value)
    return value
  }

  for (const [name, fn] of Object.entries(options.functions ?? {})) {
    customFunctions.set(name.toUpperCase(), fn)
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
    evaluate: (formula) => run(compile(formula)),
    registerFunction: (name, fn) => {
      customFunctions.set(name.toUpperCase(), fn)
      invalidate()
    },
  }
}
