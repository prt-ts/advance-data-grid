import { FormulaError } from "./formula-error"

export type FormulaValue = number | string | boolean | null | FormulaError

export type FormulaRange = FormulaValue[][]

export type FormulaArgument = FormulaValue | FormulaRange

export function isRange(argument: FormulaArgument): argument is FormulaRange {
  return Array.isArray(argument)
}

export function toNumber(value: FormulaValue): number | FormulaError {
  if (value instanceof FormulaError || typeof value === "number") return value
  if (value === null) return 0
  if (typeof value === "boolean") return value ? 1 : 0
  const text = value.trim()
  const number = text === "" ? NaN : Number(text)
  return Number.isNaN(number)
    ? new FormulaError("#VALUE!", `"${value}" is not a number`)
    : number
}

export function toText(value: FormulaValue): string | FormulaError {
  if (value instanceof FormulaError || typeof value === "string") return value
  if (value === null) return ""
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE"
  return String(Number(value.toPrecision(15)))
}

export function toBoolean(value: FormulaValue): boolean | FormulaError {
  if (value instanceof FormulaError || typeof value === "boolean") return value
  if (value === null) return false
  if (typeof value === "number") return value !== 0
  const upper = value.trim().toUpperCase()
  if (upper === "TRUE" || upper === "FALSE") return upper === "TRUE"
  return new FormulaError("#VALUE!", `"${value}" is not TRUE or FALSE`)
}

const typeRank = (value: number | string | boolean) =>
  typeof value === "number" ? 0 : typeof value === "string" ? 1 : 2

export function compareValues(
  left: number | string | boolean | null,
  right: number | string | boolean | null
): number {
  const a =
    left ??
    (typeof right === "string" ? "" : typeof right === "boolean" ? false : 0)
  const b =
    right ?? (typeof a === "string" ? "" : typeof a === "boolean" ? false : 0)
  const rank = typeRank(a) - typeRank(b)
  if (rank !== 0) return Math.sign(rank)
  if (typeof a === "string" && typeof b === "string") {
    const x = a.toLowerCase()
    const y = b.toLowerCase()
    return x < y ? -1 : x > y ? 1 : 0
  }
  return Math.sign(Number(a) - Number(b))
}

export function finiteOrError(value: number): number | FormulaError {
  return Number.isFinite(value)
    ? value
    : new FormulaError("#NUM!", "The result is not a finite number")
}
