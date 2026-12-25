import { defaultDataGridText, type DataGridText } from "@/headless/grid-text"
import {
  isDateOnly,
  parseLocaleDate,
  parseLocaleDateTime,
  parseLocaleTime,
  readDate,
  toTimeOfDay,
} from "@/headless/locale-dates"

export type BuiltInDataType =
  | "text"
  | "number"
  | "currency"
  | "percent"
  | "date"
  | "datetime"
  | "time"
  | "boolean"
  | "select"
  | "sparkline"

export type DataGridDataType = BuiltInDataType | (string & {})

/** The kind of content a Loading Skeleton cell imitates. */
export type DataGridSkeletonKind =
  "text" | "number" | "badge" | "checkbox" | "avatar"

export type FormatOptions = Intl.NumberFormatOptions &
  Intl.DateTimeFormatOptions

export interface DataTypeFormatContext {
  locale: string | undefined
  formatOptions: FormatOptions | undefined
  text: DataGridText
}

export interface DataTypeDefinition {
  format: (value: unknown, context: DataTypeFormatContext) => string
  align?: "start" | "end"
  /** The Condition Filter type for this data type; `"text"` when omitted. */
  filterType?: string
  /** The filter the column's header opens; `"condition"` when omitted. */
  filter?: "condition" | "set"
  skeleton?: DataGridSkeletonKind
  /** Default for the column's `enableSorting`; sortable when omitted. */
  enableSorting?: boolean
  /** The cell type exports write; formatted text when omitted. */
  exportAs?: "number" | "date" | "boolean"
  /** The `Intl` options `format` uses before the column's `formatOptions`, so exports can match it. */
  intlOptions?: FormatOptions
  /** Excel number format code, e.g. `"#,##0.00"`; derived from `intlOptions` when omitted. */
  excelFormat?: string
  /** Name of the type's Cell Editor; cells can't be edited when it has none. */
  cellEditor?: string
  /** Turns typed or pasted text into a value: `null` for empty text, `undefined` when invalid. */
  parse?: (text: string, context: DataTypeFormatContext) => unknown
  /** Aggregation names offered in the column menu; count, first and last when omitted. */
  aggregations?: string[]
}

export type DataTypeRegistry = Record<string, DataTypeDefinition>

const formatters = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>()

function cached<T extends Intl.NumberFormat | Intl.DateTimeFormat>(
  kind: string,
  locale: string | undefined,
  options: FormatOptions,
  create: () => T
): T {
  const key = `${kind}|${locale ?? ""}|${JSON.stringify(options)}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = create()
    formatters.set(key, formatter)
  }
  return formatter as T
}

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === ""

const separators = new Map<string, { group: string; decimal: string }>()

/** Reads a number typed in the locale's style ("1.234,5" in de-DE); `null` when empty, `undefined` when invalid. */
export function parseLocaleNumber(
  text: string,
  locale: string | undefined
): number | null | undefined {
  let trimmed = text.trim()
  if (trimmed === "") return null
  // Pasted spreadsheet text: "(1.5)" is negative, "25%" is 0.25, currency signs drop.
  const negative = /^\(.*\)$/.test(trimmed)
  if (negative) trimmed = trimmed.slice(1, -1)
  const percent = /%$/.test(trimmed)
  if (percent) trimmed = trimmed.slice(0, -1)
  trimmed = trimmed.replace(/\p{Sc}/gu, "").trim()
  const key = locale ?? ""
  let marks = separators.get(key)
  if (!marks) {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6)
    marks = {
      group: parts.find((part) => part.type === "group")?.value ?? ",",
      decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
    }
    separators.set(key, marks)
  }
  let normalized = trimmed.replace(/[\s\u00a0\u202f]/g, "")
  if (marks.group.trim()) normalized = normalized.split(marks.group).join("")
  normalized = normalized.replace(marks.decimal, ".")
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(normalized)) {
    return undefined
  }
  const number = Number(normalized) * (negative ? -1 : 1)
  if (!Number.isFinite(number)) return undefined
  return percent ? number / 100 : number
}

function parseBoolean(text: string, words: DataGridText) {
  const value = text.trim().toLowerCase()
  if (value === "") return null
  if (["true", "yes", "1", words.booleanTrue.toLowerCase()].includes(value)) {
    return true
  }
  if (["false", "no", "0", words.booleanFalse.toLowerCase()].includes(value)) {
    return false
  }
  return undefined
}

const currencyMarks = new Map<string, RegExp>()
const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Reads an amount typed with or without the currency's symbol or code ("1.234,5 €" in de-DE). */
export function parseLocaleCurrency(
  text: string,
  locale: string | undefined,
  currency = "USD"
): number | null | undefined {
  const key = `${locale ?? ""}|${currency}`
  let marks = currencyMarks.get(key)
  if (!marks) {
    const values = new Set([currency])
    for (const currencyDisplay of ["symbol", "narrowSymbol", "code"] as const) {
      for (const part of new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        currencyDisplay,
      }).formatToParts(1)) {
        if (part.type === "currency") values.add(part.value)
      }
    }
    const sorted = [...values].sort((a, b) => b.length - a.length)
    marks = new RegExp(sorted.map(escapeRegExp).join("|"), "gi")
    currencyMarks.set(key, marks)
  }
  return parseLocaleNumber(text.replace(marks, ""), locale)
}

const percentSigns = new Map<string, string>()

/** Reads a percentage: "25%" is 0.25, a bare number is taken as it is (like pasting into Excel). */
export function parseLocalePercent(
  text: string,
  locale: string | undefined
): number | null | undefined {
  const key = locale ?? ""
  let sign = percentSigns.get(key)
  if (sign === undefined) {
    sign =
      new Intl.NumberFormat(locale, { style: "percent" })
        .formatToParts(1)
        .find((part) => part.type === "percentSign")?.value ?? "%"
    percentSigns.set(key, sign)
  }
  const stripped = text.split(sign).join("").split("%").join("")
  const number = parseLocaleNumber(stripped, locale)
  if (stripped === text || number === null || number === undefined) {
    return number
  }
  return Number((number / 100).toPrecision(15))
}

function numberType(
  defaults: FormatOptions,
  cellEditor = "number"
): DataTypeDefinition {
  return {
    align: "end",
    cellEditor,
    parse: (text, { locale, formatOptions }) => {
      const options = { ...defaults, ...formatOptions }
      if (options.style === "currency") {
        return parseLocaleCurrency(text, locale, options.currency)
      }
      if (options.style === "percent") return parseLocalePercent(text, locale)
      return parseLocaleNumber(text, locale)
    },
    filterType: "number",
    exportAs: "number",
    intlOptions: defaults,
    skeleton: "number",
    aggregations: ["sum", "mean", "count", "min", "max", "first", "last"],
    format: (value, { locale, formatOptions }) => {
      if (isBlank(value)) return ""
      const number = Number(value)
      if (Number.isNaN(number)) return String(value)
      const options = { ...defaults, ...formatOptions }
      return cached(
        "number",
        locale,
        options,
        () => new Intl.NumberFormat(locale, options)
      ).format(number)
    },
  }
}

function dateType(
  defaults: FormatOptions,
  filterType: string,
  parse: (text: string, locale: string | undefined) => unknown
): DataTypeDefinition {
  return {
    filterType,
    cellEditor: filterType,
    parse: (text, { locale }) => {
      const value = parse(text, locale)
      if (value !== undefined || !/\p{L}/u.test(text) || !/\d/.test(text)) {
        return value
      }
      // dates with a month name, as the Grid shows them ("Mar 4, 2024")
      const time = Date.parse(text)
      if (Number.isNaN(time)) return undefined
      const date = new Date(time)
      return filterType === "date"
        ? new Date(date.getFullYear(), date.getMonth(), date.getDate())
        : date
    },
    exportAs: "date",
    intlOptions: defaults,
    aggregations: ["count", "min", "max", "first", "last"],
    format: (value, { locale, formatOptions }) => {
      if (isBlank(value)) return ""
      const date = readDate(value)
      if (!date) return String(value)
      const options = { ...defaults, ...formatOptions }
      // a day without a time has no time zone to convert to
      if (isDateOnly(value)) delete options.timeZone
      return cached(
        "date",
        locale,
        options,
        () => new Intl.DateTimeFormat(locale, options)
      ).format(date)
    },
  }
}

const finiteValues = (values: unknown): number[] =>
  Array.isArray(values)
    ? values.filter(
        (value): value is number =>
          typeof value === "number" && Number.isFinite(value)
      )
    : []

/** Text summary of a numeric series, e.g. "Trend of 3 values from 0 to 10, low 0, high 10". */
export function summarizeSparkline(
  values: unknown,
  {
    locale,
    formatOptions,
    text = defaultDataGridText,
  }: Partial<DataTypeFormatContext> = {}
): string {
  const numbers = finiteValues(values)
  const first = numbers[0]
  const last = numbers[numbers.length - 1]
  if (first === undefined || last === undefined) return text.sparklineEmpty
  const options = formatOptions ?? {}
  const format = (value: number) =>
    cached(
      "number",
      locale,
      options,
      () => new Intl.NumberFormat(locale, options)
    ).format(value)
  return text.sparklineSummary({
    count: numbers.length,
    first: format(first),
    last: format(last),
    low: format(numbers.reduce((a, b) => Math.min(a, b))),
    high: format(numbers.reduce((a, b) => Math.max(a, b))),
  })
}

const asText = (value: unknown) => (isBlank(value) ? "" : String(value))

export const builtInDataTypes: Record<BuiltInDataType, DataTypeDefinition> = {
  text: {
    format: asText,
    cellEditor: "text",
    parse: (text) => (text === "" ? null : text),
  },
  number: numberType({}),
  currency: numberType({ style: "currency", currency: "USD" }, "currency"),
  percent: numberType(
    { style: "percent", maximumFractionDigits: 2 },
    "percent"
  ),
  date: dateType({ dateStyle: "medium" }, "date", parseLocaleDate),
  datetime: dateType(
    { dateStyle: "medium", timeStyle: "short" },
    "datetime",
    parseLocaleDateTime
  ),
  time: {
    cellEditor: "time",
    parse: (text, { locale }) => parseLocaleTime(text, locale),
    format: (value, { locale, formatOptions }) => {
      if (isBlank(value)) return ""
      const time = toTimeOfDay(value)
      if (!time) return String(value)
      const options = { timeStyle: "short" as const, ...formatOptions }
      return cached(
        "date",
        locale,
        options,
        () => new Intl.DateTimeFormat(locale, options)
      ).format(new Date(2000, 0, 1, time.hours, time.minutes, time.seconds))
    },
  },
  boolean: {
    cellEditor: "checkbox",
    filterType: "boolean",
    exportAs: "boolean",
    skeleton: "checkbox",
    parse: (value, { text }) => parseBoolean(value, text),
    format: (value, { text }) =>
      isBlank(value) ? "" : value ? text.booleanTrue : text.booleanFalse,
  },
  select: {
    format: asText,
    parse: (text) => (text === "" ? null : text),
    skeleton: "badge",
    filter: "set",
    cellEditor: "select",
  },
  sparkline: { format: summarizeSparkline, enableSorting: false },
}
