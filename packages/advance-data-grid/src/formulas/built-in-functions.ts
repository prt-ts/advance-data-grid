import { FormulaError } from "./formula-error"
import {
  compareValues,
  finiteOrError,
  isRange,
  toBoolean,
  toNumber,
  toText,
  type FormulaArgument,
  type FormulaRange,
  type FormulaValue,
} from "./formula-value"

export interface BuiltInFunction {
  minArgs: number
  maxArgs?: number
  takesReferences?: boolean
  call: (args: FormulaArgument[]) => FormulaValue
}

const valueError = (message: string) => new FormulaError("#VALUE!", message)

function scalars(args: FormulaArgument[]): FormulaValue[] | FormulaError {
  const values: FormulaValue[] = []
  for (const arg of args) {
    if (isRange(arg)) {
      if (arg.length !== 1 || arg[0]?.length !== 1)
        return valueError("A range was given where one value is expected")
      values.push(arg[0][0] ?? null)
    } else values.push(arg)
  }
  return values
}

function numberArgs(args: FormulaArgument[]): number[] | FormulaError {
  const values = scalars(args)
  if (values instanceof FormulaError) return values
  const numbers: number[] = []
  for (const value of values) {
    const number = toNumber(value)
    if (number instanceof FormulaError) return number
    numbers.push(number)
  }
  return numbers
}

function textArgs(args: FormulaArgument[]): string[] | FormulaError {
  const values = scalars(args)
  if (values instanceof FormulaError) return values
  const texts: string[] = []
  for (const value of values) {
    const text = toText(value)
    if (text instanceof FormulaError) return text
    texts.push(text)
  }
  return texts
}

function collectNumbers(args: FormulaArgument[]): number[] | FormulaError {
  const numbers: number[] = []
  for (const arg of args) {
    if (isRange(arg)) {
      for (const value of arg.flat()) {
        if (value instanceof FormulaError) return value
        if (typeof value === "number") numbers.push(value)
      }
    } else {
      const number = toNumber(arg)
      if (number instanceof FormulaError) return number
      numbers.push(number)
    }
  }
  return numbers
}

function collectBooleans(args: FormulaArgument[]): boolean[] | FormulaError {
  const booleans: boolean[] = []
  for (const arg of args) {
    if (isRange(arg)) {
      for (const value of arg.flat()) {
        if (value instanceof FormulaError) return value
        if (typeof value === "boolean") booleans.push(value)
        else if (typeof value === "number") booleans.push(value !== 0)
      }
    } else {
      const boolean = toBoolean(arg)
      if (boolean instanceof FormulaError) return boolean
      booleans.push(boolean)
    }
  }
  if (booleans.length === 0)
    return valueError("No TRUE or FALSE values were given")
  return booleans
}

const numeric = (
  minArgs: number,
  maxArgs: number,
  compute: (...numbers: number[]) => FormulaValue
): BuiltInFunction => ({
  minArgs,
  maxArgs,
  call: (args) => {
    const numbers = numberArgs(args)
    if (numbers instanceof FormulaError) return numbers
    const result = compute(...numbers)
    return typeof result === "number" ? finiteOrError(result) : result
  },
})

const textual = (
  minArgs: number,
  maxArgs: number,
  compute: (text: string, ...numbers: number[]) => FormulaValue
): BuiltInFunction => ({
  minArgs,
  maxArgs,
  call: (args) => {
    const [first, ...rest] = args
    const texts = textArgs([first ?? null])
    if (texts instanceof FormulaError) return texts
    const numbers = numberArgs(rest)
    if (numbers instanceof FormulaError) return numbers
    return compute(texts[0] ?? "", ...numbers)
  },
})

const aggregate = (
  compute: (numbers: number[]) => FormulaValue
): BuiltInFunction => ({
  minArgs: 1,
  takesReferences: true,
  call: (args) => {
    const numbers = collectNumbers(args)
    return numbers instanceof FormulaError ? numbers : compute(numbers)
  },
})

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0)

function round(
  number: number,
  digits: number,
  mode: "nearest" | "up" | "down"
) {
  const factor = 10 ** Math.trunc(digits)
  const scaled = Number((Math.abs(number) * factor).toPrecision(15))
  const rounded =
    mode === "nearest"
      ? Math.round(scaled)
      : mode === "up"
        ? Math.ceil(scaled)
        : Math.floor(scaled)
  return (Math.sign(number) * rounded) / factor
}

const onlyNumbers = (values: FormulaValue[]) =>
  values.filter((value): value is number => typeof value === "number")

const blank = (value: FormulaValue) => value === null || value === ""

function matchCriterion(
  criterion: FormulaValue
): (value: FormulaValue) => boolean {
  if (criterion === null) return blank
  if (criterion instanceof FormulaError) return () => false
  if (typeof criterion !== "string") return (value) => value === criterion
  const [, operator = "=", operand = ""] =
    /^(<>|<=|>=|<|>|=)?(.*)$/s.exec(criterion) ?? []
  const number = operand.trim() === "" ? NaN : Number(operand)
  const test = (order: number) =>
    operator === "="
      ? order === 0
      : operator === "<>"
        ? order !== 0
        : operator === "<"
          ? order < 0
          : operator === "<="
            ? order <= 0
            : operator === ">"
              ? order > 0
              : order >= 0
  if (!Number.isNaN(number))
    return (value) =>
      typeof value === "number" && test(Math.sign(value - number))
  if (operator === "=" || operator === "<>") {
    const pattern = new RegExp(
      `^${operand
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replaceAll("*", ".*")
        .replaceAll("?", ".")}$`,
      "is"
    )
    return (value) => {
      if (value instanceof FormulaError) return false
      const text = toText(value) as string
      const matches = operand === "" ? blank(value) : pattern.test(text)
      return operator === "=" ? matches : !matches
    }
  }
  return (value) =>
    typeof value === "string" && test(compareValues(value, operand))
}

function conditional(
  compute: (matched: FormulaValue[]) => FormulaValue
): BuiltInFunction {
  return {
    minArgs: 2,
    maxArgs: 3,
    takesReferences: true,
    call: ([range, criterion, valueRange]) => {
      if (!range || !isRange(range))
        return valueError("The first argument must be a range")
      const criteria = scalars([criterion ?? null])
      if (criteria instanceof FormulaError) return criteria
      const [condition = null] = criteria
      if (condition instanceof FormulaError) return condition
      const matches = matchCriterion(condition)
      const values: FormulaRange =
        valueRange === undefined
          ? range
          : isRange(valueRange)
            ? valueRange
            : [[valueRange]]
      const matched: FormulaValue[] = []
      range.forEach((row, r) =>
        row.forEach((value, c) => {
          if (matches(value)) matched.push(values[r]?.[c] ?? null)
        })
      )
      return compute(matched)
    },
  }
}

const is = (check: (value: FormulaValue) => boolean): BuiltInFunction => ({
  minArgs: 1,
  maxArgs: 1,
  call: (args) => {
    const values = scalars(args)
    return values instanceof FormulaError ? values : check(values[0] ?? null)
  },
})

const concat: BuiltInFunction = {
  minArgs: 1,
  call: (args) => {
    let result = ""
    for (const value of args.flatMap((arg) =>
      isRange(arg) ? arg.flat() : [arg]
    )) {
      const text = toText(value)
      if (text instanceof FormulaError) return text
      result += text
    }
    return result
  },
}

export const builtInFunctions: Record<string, BuiltInFunction> = {
  SUM: aggregate(sum),
  PRODUCT: aggregate((numbers) =>
    finiteOrError(numbers.reduce((total, n) => total * n, 1))
  ),
  AVERAGE: aggregate((numbers) =>
    numbers.length === 0
      ? new FormulaError("#DIV/0!", "AVERAGE has no numbers to average")
      : sum(numbers) / numbers.length
  ),
  MIN: aggregate((numbers) =>
    numbers.length === 0 ? 0 : Math.min(...numbers)
  ),
  MAX: aggregate((numbers) =>
    numbers.length === 0 ? 0 : Math.max(...numbers)
  ),
  COUNT: {
    minArgs: 1,
    takesReferences: true,
    call: (args) =>
      args.reduce<number>((count, arg) => {
        if (isRange(arg))
          return count + arg.flat().filter((v) => typeof v === "number").length
        return (
          count + (typeof toNumber(arg) === "number" && arg !== null ? 1 : 0)
        )
      }, 0),
  },
  COUNTA: {
    minArgs: 1,
    takesReferences: true,
    call: (args) =>
      args.reduce<number>(
        (count, arg) =>
          count +
          (isRange(arg)
            ? arg.flat().filter((v) => v !== null).length
            : arg === null
              ? 0
              : 1),
        0
      ),
  },
  COUNTBLANK: {
    minArgs: 1,
    maxArgs: 1,
    takesReferences: true,
    call: ([range]) =>
      range !== undefined && isRange(range)
        ? range.flat().filter(blank).length
        : valueError("COUNTBLANK needs a range"),
  },
  COUNTIF: { ...conditional((matched) => matched.length), maxArgs: 2 },
  SUMIF: conditional((matched) => sum(onlyNumbers(matched))),
  AVERAGEIF: conditional((matched) => {
    const numbers = onlyNumbers(matched)
    return numbers.length === 0
      ? new FormulaError("#DIV/0!", "No cells matched the criterion")
      : sum(numbers) / numbers.length
  }),
  IF: {
    minArgs: 2,
    maxArgs: 3,
    call: (args) => {
      const values = scalars(args)
      if (values instanceof FormulaError) return values
      const [condition = null, whenTrue = null, whenFalse = false] = values
      const test = toBoolean(condition)
      if (test instanceof FormulaError) return test
      return test ? whenTrue : whenFalse
    },
  },
  IFERROR: {
    minArgs: 2,
    maxArgs: 2,
    call: (args) => {
      const values = scalars(args)
      if (values instanceof FormulaError) return values
      const [value = null, fallback = null] = values
      return value instanceof FormulaError ? fallback : value
    },
  },
  AND: {
    minArgs: 1,
    takesReferences: true,
    call: (args) => {
      const booleans = collectBooleans(args)
      return booleans instanceof FormulaError
        ? booleans
        : booleans.every(Boolean)
    },
  },
  OR: {
    minArgs: 1,
    takesReferences: true,
    call: (args) => {
      const booleans = collectBooleans(args)
      return booleans instanceof FormulaError
        ? booleans
        : booleans.some(Boolean)
    },
  },
  NOT: {
    minArgs: 1,
    maxArgs: 1,
    call: (args) => {
      const values = scalars(args)
      if (values instanceof FormulaError) return values
      const boolean = toBoolean(values[0] ?? null)
      return boolean instanceof FormulaError ? boolean : !boolean
    },
  },
  ROUND: numeric(1, 2, (n, digits = 0) => round(n, digits, "nearest")),
  ROUNDUP: numeric(1, 2, (n, digits = 0) => round(n, digits, "up")),
  ROUNDDOWN: numeric(1, 2, (n, digits = 0) => round(n, digits, "down")),
  ABS: numeric(1, 1, Math.abs),
  INT: numeric(1, 1, Math.floor),
  MOD: numeric(2, 2, (n, divisor) =>
    divisor === 0
      ? new FormulaError("#DIV/0!", "MOD by zero")
      : n - divisor! * Math.floor(n / divisor!)
  ),
  POWER: numeric(2, 2, (base, exponent) => base ** exponent!),
  SQRT: numeric(1, 1, (n) =>
    n < 0
      ? new FormulaError("#NUM!", "SQRT of a negative number")
      : Math.sqrt(n)
  ),
  CONCAT: concat,
  CONCATENATE: concat,
  LEN: textual(1, 1, (text) => text.length),
  UPPER: textual(1, 1, (text) => text.toUpperCase()),
  LOWER: textual(1, 1, (text) => text.toLowerCase()),
  TRIM: textual(1, 1, (text) => text.trim().replace(/ {2,}/g, " ")),
  LEFT: textual(1, 2, (text, count = 1) =>
    count < 0
      ? valueError("LEFT needs a count of 0 or more")
      : text.slice(0, count)
  ),
  RIGHT: textual(1, 2, (text, count = 1) =>
    count < 0
      ? valueError("RIGHT needs a count of 0 or more")
      : count === 0
        ? ""
        : text.slice(-count)
  ),
  MID: textual(3, 3, (text, start, count) =>
    start! < 1 || count! < 0
      ? valueError("MID needs a start of 1 or more and a count of 0 or more")
      : text.slice(start! - 1, start! - 1 + count!)
  ),
  ISBLANK: is((value) => value === null),
  ISNUMBER: is((value) => typeof value === "number"),
  ISTEXT: is((value) => typeof value === "string"),
  ISERROR: is((value) => value instanceof FormulaError),
}
