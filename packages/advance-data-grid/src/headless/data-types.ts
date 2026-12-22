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
}

export interface DataTypeDefinition {
  format: (value: unknown, context: DataTypeFormatContext) => string
  align?: "start" | "end"
  /** The Condition Filter type for this data type; `"text"` when omitted. */
  filterType?: string
  skeleton?: DataGridSkeletonKind
  /** Default for the column's `enableSorting`; sortable when omitted. */
  enableSorting?: boolean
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

function numberType(defaults: FormatOptions): DataTypeDefinition {
  return {
    align: "end",
    filterType: "number",
    skeleton: "number",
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
  { locale, formatOptions }: Partial<DataTypeFormatContext> = {}
): string {
  const numbers = finiteValues(values)
  const first = numbers[0]
  const last = numbers[numbers.length - 1]
  if (first === undefined || last === undefined) return "No trend values"
  const options = formatOptions ?? {}
  const format = (value: number) =>
    cached(
      "number",
      locale,
      options,
      () => new Intl.NumberFormat(locale, options)
    ).format(value)
  const count = numbers.length === 1 ? "1 value" : `${numbers.length} values`
  const low = numbers.reduce((a, b) => Math.min(a, b))
  const high = numbers.reduce((a, b) => Math.max(a, b))
  return `Trend of ${count} from ${format(first)} to ${format(last)}, low ${format(low)}, high ${format(high)}`
}

const asText = (value: unknown) => (isBlank(value) ? "" : String(value))

export const builtInDataTypes: Record<BuiltInDataType, DataTypeDefinition> = {
  text: { format: asText },
  number: numberType({}),
  currency: numberType({ style: "currency", currency: "USD" }),
  percent: numberType({ style: "percent", maximumFractionDigits: 2 }),
  date: dateType({ dateStyle: "medium" }, "date"),
  datetime: dateType({ dateStyle: "medium", timeStyle: "short" }, "datetime"),
  boolean: {
    filterType: "boolean",
    skeleton: "checkbox",
    format: (value) => (isBlank(value) ? "" : value ? "Yes" : "No"),
  },
  select: { format: asText, skeleton: "badge" },
  sparkline: { format: summarizeSparkline, enableSorting: false },
}
