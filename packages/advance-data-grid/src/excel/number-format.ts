import type { FormatOptions } from "@/headless/data-types"

const general = "General"
const cache = new Map<string, string>()

function cached(key: string, create: () => string) {
  let format = cache.get(key)
  if (format === undefined) {
    format = create()
    cache.set(key, format)
  }
  return format
}

// Excel shows these characters without quotes.
const plain = /^[$\-+/():!^&'~{}<>= ]*$/

const quote = (text: string) =>
  plain.test(text) ? text : `"${text.replaceAll('"', "")}"`

function fractionDigits(value: number, min: number, max: number) {
  const fraction = Math.abs(value).toFixed(max).split(".")[1] ?? ""
  return Math.max(min, fraction.replace(/0+$/, "").length)
}

/** The Excel number format that shows `value` the way `Intl.NumberFormat` would. */
export function excelNumberFormat(
  value: number,
  locale: string | undefined,
  options: FormatOptions = {}
): string {
  const formatter = new Intl.NumberFormat(locale, options)
  const resolved = formatter.resolvedOptions()
  const { minimumFractionDigits, maximumFractionDigits, style, notation } =
    resolved
  if (
    notation !== "standard" ||
    style === "unit" ||
    minimumFractionDigits === undefined ||
    maximumFractionDigits === undefined
  ) {
    return general
  }
  const digits = fractionDigits(
    style === "percent" ? value * 100 : value,
    minimumFractionDigits,
    maximumFractionDigits
  )
  return cached(
    `n|${locale ?? ""}|${JSON.stringify(options)}|${digits}`,
    () => {
      const grouping = resolved.useGrouping !== false
      const number =
        (grouping ? "#,##0" : "0") + (digits ? `.${"0".repeat(digits)}` : "")
      let format = ""
      let literal = ""
      let numberWritten = false
      const write = (code: string) => {
        format += quote(literal) + code
        literal = ""
      }
      for (const part of formatter.formatToParts(1)) {
        switch (part.type) {
          case "integer":
          case "group":
          case "decimal":
          case "fraction":
            if (!numberWritten) write(number)
            numberWritten = true
            break
          case "percentSign":
            write("%")
            break
          case "plusSign":
          case "minusSign":
            break
          default:
            literal += part.value
        }
      }
      return format + quote(literal)
    }
  )
}

const sample = new Date(2009, 0, 5, 3, 4, 5)

function dateCode(
  type: string,
  value: string,
  longName: (field: "month" | "weekday") => string
): string {
  switch (type) {
    case "year":
      return value.length === 2 ? "yy" : "yyyy"
    case "month":
      if (value === "1") return "m"
      if (value === "01") return "mm"
      return value === longName("month") ? "mmmm" : "mmm"
    case "day":
      return value === "05" ? "dd" : "d"
    case "weekday":
      return value === longName("weekday") ? "dddd" : "ddd"
    case "hour":
      return value === "03" ? "hh" : "h"
    case "minute":
      return "mm"
    case "second":
      return "ss"
    case "dayPeriod":
      return "AM/PM"
    case "timeZoneName":
      return ""
    default:
      return quote(value)
  }
}

/** The Excel date format that shows dates the way `Intl.DateTimeFormat` would. */
export function excelDateFormat(
  locale: string | undefined,
  options: FormatOptions = {}
): string {
  return cached(`d|${locale ?? ""}|${JSON.stringify(options)}`, () => {
    const latn = { ...options, numberingSystem: "latn" }
    const parts = new Intl.DateTimeFormat(locale, latn).formatToParts(sample)
    const longName = (field: "month" | "weekday") =>
      new Intl.DateTimeFormat(locale, { [field]: "long" }).format(sample)
    let format = ""
    let literal = ""
    for (const { type, value } of parts) {
      if (type === "literal") {
        literal += value
        continue
      }
      format += quote(literal) + dateCode(type, value, longName)
      literal = ""
    }
    return format + quote(literal)
  })
}
