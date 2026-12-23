import { defaultDataGridText, type DataGridText } from "@/headless/grid-text"

export type BuiltInDataType =
  | "text"
  | "number"
  | "currency"
  | "percent"
  | "date"
  | "datetime"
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

const dateOrders = new Map<string, string[]>()

/** Reads a date: ISO, numeric in the locale's day/month/year order, or text `Date` understands. */
export function parseLocaleDate(
  text: string,
  locale: string | undefined
): Date | null | undefined {
  const trimmed = text.trim()
  if (trimmed === "") return null
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed)
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const numeric = /^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})$/.exec(trimmed)
  if (numeric) {
    const key = locale ?? ""
    let order = dateOrders.get(key)
    if (!order) {
      order = new Intl.DateTimeFormat(locale)
        .formatToParts(new Date(2000, 10, 22))
        .map((part) => part.type)
        .filter((type) => type === "day" || type === "month" || type === "year")
      dateOrders.set(key, order)
    }
    const parts: Record<string, number> = {}
    order.forEach((type, index) => (parts[type] = Number(numeric[index + 1])))
    const { year = NaN, month = NaN, day = NaN } = parts
    const date = new Date(year < 100 ? 2000 + year : year, month - 1, day)
    return date.getMonth() === month - 1 && date.getDate() === day
      ? date
      : undefined
  }
  const time = Date.parse(trimmed)
  return Number.isNaN(time) ? undefined : new Date(time)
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

function numberType(defaults: FormatOptions): DataTypeDefinition {
  return {
    align: "end",
    cellEditor: "number",
    parse: (text, { locale }) => parseLocaleNumber(text, locale),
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
  filterType: string
): DataTypeDefinition {
  return {
    filterType,
    parse: (text, { locale }) => parseLocaleDate(text, locale),
    exportAs: "date",
    intlOptions: defaults,
    aggregations: ["count", "min", "max", "first", "last"],
    format: (value, { locale, formatOptions }) => {
      if (isBlank(value)) return ""
      const date =
        value instanceof Date ? value : new Date(value as string | number)
      if (Number.isNaN(date.getTime())) return String(value)
      const options = { ...defaults, ...formatOptions }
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
  currency: numberType({ style: "currency", currency: "USD" }),
  percent: numberType({ style: "percent", maximumFractionDigits: 2 }),
  date: dateType({ dateStyle: "medium" }, "date"),
  datetime: dateType({ dateStyle: "medium", timeStyle: "short" }, "datetime"),
  boolean: {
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
  },
  sparkline: { format: summarizeSparkline, enableSorting: false },
}
