import { builtInFunctions } from "./built-in-functions"
import type { CellAddress } from "./cell-address"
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

export type FormulaFunction = (...args: FormulaArgument[]) => FormulaValue

export type CallNode = Extract<FormulaNode, { type: "call" }>

/** Where references in a formula read their values from. */
export interface FormulaScope {
  cell: (address: CellAddress) => FormulaValue
  range: (start: CellAddress, end: CellAddress) => FormulaRange
  /** Resolves a call that is a reference (the Grid's `REF`); `undefined` for an ordinary function. */
  reference?: (node: CallNode) => FormulaArgument | undefined
  functions: ReadonlyMap<string, FormulaFunction>
}

export function compileFormula(formula: string): FormulaNode | FormulaError {
  try {
    return parseFormula(formula)
  } catch (error) {
    if (error instanceof FormulaError) return error
    throw error
  }
}

const rangeOutsideFunction = () =>
  new FormulaError("#VALUE!", "A range can only be used inside a function")

export function evaluateFormula(
  formula: FormulaNode | FormulaError,
  scope: FormulaScope
): FormulaValue {
  if (formula instanceof FormulaError) return formula
  const result = evaluateNode(formula)
  return isRange(result) ? rangeOutsideFunction() : result

  function scalar(node: FormulaNode): FormulaValue {
    const result = evaluateNode(node)
    return isRange(result) ? rangeOutsideFunction() : result
  }

  function evaluateNode(node: FormulaNode): FormulaArgument {
    switch (node.type) {
      case "literal":
        return node.value
      case "cell":
        return scope.cell(node.address)
      case "range":
        return scope.range(node.start, node.end)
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
        return scope.reference?.(node) ?? call(node.name, node.args)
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

  function asReference(node: FormulaNode): FormulaArgument | undefined {
    if (node.type === "cell") return scope.range(node.address, node.address)
    if (node.type !== "call") return undefined
    const resolved = scope.reference?.(node)
    if (resolved === undefined) return undefined
    return isRange(resolved) ? resolved : [[resolved]]
  }

  function call(name: string, argNodes: FormulaNode[]): FormulaValue {
    const custom = scope.functions.get(name)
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
    const args = argNodes.map(
      (node) =>
        (builtIn.takesReferences ? asReference(node) : undefined) ??
        evaluateNode(node)
    )
    return builtIn.call(args)
  }
}

function normalize(value: FormulaValue | undefined): FormulaValue {
  if (value === undefined) return null
  if (typeof value === "number") return finiteOrError(value)
  return value
}

export const cycleError = () =>
  new FormulaError("#CYCLE!", "The formula refers back to its own cell")
