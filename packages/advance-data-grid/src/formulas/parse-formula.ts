import { parseCellAddress, type CellAddress } from "./cell-address"
import { FormulaError } from "./formula-error"

export type BinaryOperator =
  "+" | "-" | "*" | "/" | "^" | "&" | "=" | "<>" | "<" | ">" | "<=" | ">="

export type FormulaNode =
  | { type: "literal"; value: number | string | boolean }
  | { type: "cell"; address: CellAddress }
  | { type: "range"; start: CellAddress; end: CellAddress }
  | { type: "name"; name: string }
  | { type: "negate"; operand: FormulaNode }
  | { type: "percent"; operand: FormulaNode }
  | {
      type: "binary"
      operator: BinaryOperator
      left: FormulaNode
      right: FormulaNode
    }
  | { type: "call"; name: string; args: FormulaNode[] }

export type Token = (
  | { type: "number"; value: number }
  | { type: "string"; value: string }
  | { type: "word"; value: string }
  | { type: "operator"; value: string }
) & { start: number; end: number }

const tokenPattern =
  /\s*(?:(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|"((?:[^"]|"")*)"|(\$?[A-Za-z_][A-Za-z0-9_.]*\$?\d*)|(<>|<=|>=|[-+*/^&%=<>(),:]))/y

/** Splits formula text (without its "=") into tokens; `start`/`end` are offsets into `text`. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = []
  tokenPattern.lastIndex = 0
  let index = 0
  while (index < text.length) {
    if (/^\s*$/.test(text.slice(index))) break
    tokenPattern.lastIndex = index
    const match = tokenPattern.exec(text)
    if (!match) throw syntaxError()
    const [whole, number, string, word, operator] = match
    const end = index + whole.length
    const start = end - whole.trimStart().length
    if (number !== undefined)
      tokens.push({ type: "number", value: Number(number), start, end })
    else if (string !== undefined)
      tokens.push({
        type: "string",
        value: string.replaceAll('""', '"'),
        start,
        end,
      })
    else if (word !== undefined)
      tokens.push({ type: "word", value: word, start, end })
    else if (operator !== undefined)
      tokens.push({ type: "operator", value: operator, start, end })
    index = end
  }
  return tokens
}

const infixPower: Record<string, number> = {
  "=": 1,
  "<>": 1,
  "<": 1,
  ">": 1,
  "<=": 1,
  ">=": 1,
  "&": 2,
  "+": 3,
  "-": 3,
  "*": 4,
  "/": 4,
  "^": 5,
}
const percentPower = 6
const prefixPower = 7

function syntaxError(message = "The formula could not be read") {
  return new FormulaError("#ERROR!", message)
}

export function parseFormula(formula: string): FormulaNode {
  const tokens = tokenize(formula.replace(/^\s*=/, ""))
  let position = 0

  const peek = () => tokens[position]
  const isOperator = (value: string) => {
    const token = peek()
    return token?.type === "operator" && token.value === value
  }
  const expectOperator = (value: string) => {
    if (!isOperator(value)) throw syntaxError(`Expected "${value}"`)
    position++
  }

  function parseExpression(minPower: number): FormulaNode {
    let left = parsePrefix()
    for (;;) {
      const token = peek()
      if (token?.type !== "operator") break
      if (token.value === "%") {
        if (percentPower < minPower) break
        position++
        left = { type: "percent", operand: left }
        continue
      }
      const power = infixPower[token.value]
      if (power === undefined || power < minPower) break
      position++
      const right = parseExpression(power + 1)
      left = {
        type: "binary",
        operator: token.value as BinaryOperator,
        left,
        right,
      }
    }
    return left
  }

  function parsePrefix(): FormulaNode {
    const token = tokens[position++]
    if (!token) throw syntaxError("The formula ends too early")
    switch (token.type) {
      case "number":
      case "string":
        return { type: "literal", value: token.value }
      case "word":
        return parseWord(token.value)
      case "operator":
        if (token.value === "-")
          return { type: "negate", operand: parseExpression(prefixPower) }
        if (token.value === "+") return parseExpression(prefixPower)
        if (token.value === "(") {
          const inner = parseExpression(0)
          expectOperator(")")
          return inner
        }
    }
    throw syntaxError(`Unexpected "${token.value}"`)
  }

  function parseWord(word: string): FormulaNode {
    if (isOperator("(")) {
      position++
      const args: FormulaNode[] = []
      if (!isOperator(")")) {
        do args.push(parseExpression(0))
        while (isOperator(",") && ++position)
      }
      expectOperator(")")
      return { type: "call", name: word.toUpperCase(), args }
    }
    const start = parseCellAddress(word)
    if (start) {
      if (!isOperator(":")) return { type: "cell", address: start }
      position++
      const next = tokens[position++]
      const end =
        next?.type === "word" ? parseCellAddress(next.value) : undefined
      if (!end) throw syntaxError('A range needs a cell on both sides of ":"')
      return {
        type: "range",
        start: {
          row: Math.min(start.row, end.row),
          column: Math.min(start.column, end.column),
        },
        end: {
          row: Math.max(start.row, end.row),
          column: Math.max(start.column, end.column),
        },
      }
    }
    const upper = word.toUpperCase()
    if (upper === "TRUE" || upper === "FALSE")
      return { type: "literal", value: upper === "TRUE" }
    return { type: "name", name: word }
  }

  const tree = parseExpression(0)
  if (position < tokens.length) {
    const token = tokens[position]
    throw syntaxError(`Unexpected "${token?.value}"`)
  }
  return tree
}
