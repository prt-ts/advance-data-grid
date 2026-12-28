export type WranglerColumnType = "text" | "number" | "boolean" | "date"

/**
 * One column of a Wrangler Table. Missing values are always `null`. A number, boolean or date column
 * holds only that type; a text column keeps each value's own type, so it can mix them.
 */
export interface WranglerColumn {
  name: string
  type: WranglerColumnType
  values: readonly unknown[]
}

/** The rows being cleaned, stored by column. Operations return a new table and share the columns they don't touch. */
export interface WranglerTable {
  columns: readonly WranglerColumn[]
  /** Stable per row, so a preview can match rows before and after an operation. */
  rowIds: readonly number[]
  /** Changes when the rows stand for something else, e.g. groups. */
  rowSet: object
}

export interface WranglerColumnInput {
  name: string
  /** Worked out from the values when omitted. Number, boolean or date reads the values as that type. */
  type?: WranglerColumnType
}

export type WranglerRecord = Record<string, unknown>

/** A problem to show the user, such as a column that no longer exists. */
export class WranglerError extends Error {
  override name = "WranglerError"
}

export const isMissing = (value: unknown): value is null => value === null

/** An object or a list, as in JSON: what a cell can be opened to show. */
export function isNested(value: unknown): value is object {
  if (Array.isArray(value)) return true
  if (typeof value !== "object" || value === null) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

// values are never changed, so each is written once
const jsonTexts = new WeakMap<object, string>()

/** `JSON.stringify`, which can't write a `bigint` by itself. */
export const toJson = (value: unknown, space?: number) =>
  JSON.stringify(
    value,
    (_, item: unknown) => (typeof item === "bigint" ? Number(item) : item),
    space
  )

function jsonText(value: object): string {
  let text = jsonTexts.get(value)
  if (text === undefined) jsonTexts.set(value, (text = toJson(value)))
  return text
}

/** A value as the table holds it: as loaded, but every kind of missing is `null`. */
function loadValue(value: unknown): unknown {
  if (value === undefined || value === null) return null
  if (typeof value === "number") return Number.isNaN(value) ? null : value
  if (typeof value === "bigint") return Number(value)
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  // other objects, such as a Map, can't be opened
  if (typeof value === "object" && !(value instanceof Date)) {
    return isNested(value) ? value : toJson(value)
  }
  return value
}

function inferType(values: readonly unknown[]): WranglerColumnType {
  let type: WranglerColumnType | undefined
  for (const value of values) {
    if (value === null) continue
    const next =
      typeof value === "number"
        ? "number"
        : typeof value === "boolean"
          ? "boolean"
          : value instanceof Date
            ? "date"
            : "text"
    if (next === "text" || (type && type !== next)) return "text"
    type = next
  }
  return type ?? "text"
}

export function createWranglerTable(
  data: readonly object[],
  columns?: readonly WranglerColumnInput[]
): WranglerTable {
  const names = new Map<string, WranglerColumnType | undefined>()
  if (columns) {
    for (const column of columns) names.set(column.name, column.type)
  } else {
    for (const row of data) {
      for (const name of Object.keys(row)) {
        if (!names.has(name)) names.set(name, undefined)
      }
    }
  }
  return {
    columns: [...names].map(([name, wanted]) => {
      const values = data.map((row) => loadValue((row as WranglerRecord)[name]))
      const type = wanted ?? inferType(values)
      return {
        name,
        type,
        // text is the type of mixed values, so it converts nothing
        values:
          type === "text"
            ? values
            : values.map((value) => convertValue(value, type)),
      }
    }),
    rowIds: data.map((_, index) => index),
    rowSet: {},
  }
}

/** The table as plain row objects. */
export function wranglerRecords(table: WranglerTable): WranglerRecord[] {
  return table.rowIds.map((_, index) =>
    Object.fromEntries(
      table.columns.map((column) => [column.name, column.values[index]])
    )
  )
}

export function getColumn(table: WranglerTable, name: string): WranglerColumn {
  const column = table.columns.find((item) => item.name === name)
  if (!column) throw new WranglerError(`There is no column "${name}".`)
  return column
}

/** The rows at these positions, in this order. */
export function takeRows(
  table: WranglerTable,
  indexes: readonly number[]
): WranglerTable {
  return {
    ...table,
    columns: table.columns.map((column) => ({
      ...column,
      values: indexes.map((index) => column.values[index]),
    })),
    rowIds: indexes.map((index) => table.rowIds[index]!),
  }
}

export function replaceColumn(
  table: WranglerTable,
  name: string,
  change: Partial<WranglerColumn>
): WranglerTable {
  return {
    ...table,
    columns: table.columns.map((column) =>
      column.name === name ? { ...column, ...change } : column
    ),
  }
}

export function addColumns(
  table: WranglerTable,
  added: readonly WranglerColumn[]
): WranglerTable {
  const names = new Set(table.columns.map((column) => column.name))
  for (const { name } of added) {
    if (name === "") throw new WranglerError("Enter a column name.")
    if (names.has(name)) {
      throw new WranglerError(`There is already a column "${name}".`)
    }
    names.add(name)
  }
  return { ...table, columns: [...table.columns, ...added] }
}

const numberText = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i

export function parseNumber(text: string): number | null {
  const trimmed = text.trim()
  return numberText.test(trimmed) ? Number(trimmed) : null
}

const isoDate =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?)?$/
const slashDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
const namedMonth = /^(\d{1,2} [a-z]{3,9} \d{4}|[a-z]{3,9} \d{1,2},? \d{4})$/i

function localDate(parts: number[]): Date | null {
  const [
    year = 0,
    month = 1,
    day = 1,
    hour = 0,
    minute = 0,
    second = 0,
    ms = 0,
  ] = parts
  const date = new Date(year, month - 1, day, hour, minute, second, ms)
  // rejects 31 February and hour 25, which Date would roll over
  return date.getMonth() === month - 1 &&
    date.getDate() === day &&
    minute < 60 &&
    second < 60
    ? date
    : null
}

/** Reads ISO dates, month/day/year and written months, as local time; `null` for anything else. */
export function parseDate(text: string): Date | null {
  const trimmed = text.trim()
  const iso = isoDate.exec(trimmed)
  if (iso) {
    const parts = iso.slice(1, 7).map((part) => Number(part ?? 0))
    return localDate([...parts, Number((iso[7] ?? "0").padEnd(3, "0"))])
  }
  const slash = slashDate.exec(trimmed)
  if (slash) {
    return localDate([Number(slash[3]), Number(slash[1]), Number(slash[2])])
  }
  if (!namedMonth.test(trimmed)) return null
  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? null : date
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0")

export const hasTime = (date: Date) =>
  date.getHours() + date.getMinutes() + date.getSeconds() > 0

/** `2024-03-05`, or `2024-03-05T14:30:00` when the date has a time; `exact` keeps milliseconds. */
export function dateText(date: Date, exact = false): string {
  const day = `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const ms = exact ? date.getMilliseconds() : 0
  if (ms) return `${dateTimeText(date, day)}.${pad(ms, 3)}`
  return hasTime(date) ? dateTimeText(date, day) : day
}

const dateTimeText = (date: Date, day: string) =>
  `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`

export function valueText(value: unknown, exact = false): string {
  if (value === null) return ""
  if (isNested(value)) return jsonText(value)
  return value instanceof Date ? dateText(value, exact) : String(value)
}

export const trueWords = ["true", "yes", "1"]
export const falseWords = ["false", "no", "0"]

/** The value as another type; `null` when it can't be read as that type. */
export function convertValue(
  value: unknown,
  type: WranglerColumnType
): unknown {
  if (value === null) return null
  if (isNested(value) && type !== "text") return null
  switch (type) {
    case "text":
      return typeof value === "string" ? value : valueText(value)
    case "number":
      if (typeof value === "number") return value
      if (typeof value === "boolean") return value ? 1 : 0
      return typeof value === "string" ? parseNumber(value) : null
    case "boolean": {
      if (typeof value === "boolean") return value
      if (typeof value === "number") return value !== 0
      const word = String(value).trim().toLowerCase()
      if (trueWords.includes(word)) return true
      return falseWords.includes(word) ? false : null
    }
    case "date":
      if (value instanceof Date) return value
      return typeof value === "string" ? parseDate(value) : null
  }
}

/** A value the user typed for a column of this type. */
export function parseOperand(
  input: unknown,
  type: WranglerColumnType
): unknown {
  const text = String(input ?? "")
  if (type === "text") return text
  const value = convertValue(text, type)
  if (value === null) {
    const wanted = {
      number: "a number",
      boolean: "true or false",
      date: "a date",
    }
    throw new WranglerError(`Enter ${wanted[type]}.`)
  }
  return value
}

/** Whether a text column holds values of other types too. */
export const isMixed = ({ type, values }: WranglerColumn) =>
  type === "text" &&
  values.some((value) => value !== null && typeof value !== "string")

// numbers, then dates, then text, as pandas sorts a mixed column's numbers first
const typeRank = (value: unknown) =>
  typeof value === "string" ? 2 : value instanceof Date ? 1 : 0

/** Orders two values of one column. Missing values go last in both directions. */
export function compareValues(a: unknown, b: unknown, descending = false) {
  if (a === null || b === null) return Number(a === null) - Number(b === null)
  // objects and lists sort among the texts
  if (isNested(a)) a = jsonText(a)
  if (isNested(b)) b = jsonText(b)
  const order =
    typeRank(a) - typeRank(b) ||
    ((a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0)
  return descending ? -order : order
}

/** Equal for equal values, so it can key a `Map`; dates compare by time, objects and lists by content. */
export const valueKey = (value: unknown): unknown => {
  // the mark keeps dates, objects and lists apart from numbers and texts that read the same
  if (value instanceof Date) return `\0@${value.getTime()}`
  if (isNested(value)) return `\0${jsonText(value)}`
  return typeof value === "string" && value.startsWith("\0")
    ? `\0${value}`
    : value
}

/** One key per row over these columns. */
export function rowKeys(columns: readonly WranglerColumn[], count: number) {
  return Array.from({ length: count }, (_, index) =>
    columns.length === 1
      ? valueKey(columns[0]!.values[index])
      : JSON.stringify(
          columns.map((column) => {
            const value = valueKey(column.values[index])
            // JSON turns infinities into null
            return typeof value === "number" ? String(value) : [value]
          })
        )
  )
}
