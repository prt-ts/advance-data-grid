export interface TimeOfDay {
  hours: number
  minutes: number
  seconds: number
}

type DatePart = "year" | "month" | "day"

const formats = new Map<string, Intl.DateTimeFormat>()

function dateTimeFormat(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
) {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`
  let format = formats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    formats.set(key, format)
  }
  return format
}

const editDate: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}
const editTime: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
}

/** Typed form of a date in the locale, e.g. "12/22/2026" in en-US, "22.12.2026" in de-DE. */
export const formatEditDate = (date: Date, locale: string | undefined) =>
  dateTimeFormat(locale, editDate).format(date)

export const formatEditDateTime = (date: Date, locale: string | undefined) =>
  dateTimeFormat(locale, { ...editDate, ...editTime }).format(date)

export const formatEditTime = (time: TimeOfDay, locale: string | undefined) =>
  dateTimeFormat(locale, {
    ...editTime,
    second: time.seconds ? "2-digit" : undefined,
  }).format(new Date(2000, 0, 1, time.hours, time.minutes, time.seconds))

const orders = new Map<string, DatePart[]>()

function dateOrder(locale: string | undefined): DatePart[] {
  const key = locale ?? ""
  let order = orders.get(key)
  if (!order) {
    order = dateTimeFormat(locale, editDate)
      .formatToParts(new Date(2026, 11, 22))
      .map((part) => part.type)
      .filter(
        (type): type is DatePart =>
          type === "year" || type === "month" || type === "day"
      )
    orders.set(key, order)
  }
  return order
}

const dayPeriods = new Map<string, { am: string; pm: string }>()

const loose = (text: string) => text.toLowerCase().replace(/[.\s]/g, "")

function dayPeriod(locale: string | undefined) {
  const key = locale ?? ""
  let periods = dayPeriods.get(key)
  if (!periods) {
    const format = dateTimeFormat(locale, { hour: "numeric", hour12: true })
    const read = (hour: number) =>
      loose(
        format
          .formatToParts(new Date(2000, 0, 1, hour))
          .find((part) => part.type === "dayPeriod")?.value ?? ""
      )
    periods = { am: read(3), pm: read(15) }
    dayPeriods.set(key, periods)
  }
  return periods
}

// Western digits, no bidi marks, plain spaces.
function normalize(text: string) {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u200e\u200f\u061c]/g, "")
    .replace(/[\s\u00a0\u202f]+/g, " ")
    .trim()
}

function toDate(
  numbers: number[],
  digits: number[],
  locale: string | undefined
) {
  // a leading four-digit number is a year (ISO, or year-first locales)
  const order: DatePart[] =
    digits[0] === 4 ? ["year", "month", "day"] : dateOrder(locale)
  const part = (name: DatePart) => numbers[order.indexOf(name)] ?? NaN
  let year = part("year")
  const month = part("month")
  const day = part("day")
  if (digits[order.indexOf("year")]! <= 2) year += 2000
  const date = new Date(year, month - 1, day)
  date.setFullYear(year)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined
  }
  return date
}

const datePattern = /^(\d{1,4})[^\p{L}\d]+(\d{1,4})[^\p{L}\d]+(\d{1,4})(.*)$/u

function splitDate(text: string, locale: string | undefined) {
  const match = datePattern.exec(text)
  if (!match) return undefined
  const groups = [match[1]!, match[2]!, match[3]!]
  const date = toDate(
    groups.map(Number),
    groups.map((group) => group.length),
    locale
  )
  return date && { date, rest: match[4]!.replace(/^[\s,.T]+/, "") }
}

/** Reads a time typed in the locale's style ("2:30 PM", "14:30"); `null` when empty, `undefined` when invalid. */
export function readLocaleTime(
  text: string,
  locale: string | undefined
): TimeOfDay | null | undefined {
  const value = normalize(text)
  if (value === "") return null
  const match =
    /^(.*?)(\d{1,2})(?:\s*[:.h]?\s*(\d{2}))?(?:\s*[:.]\s*(\d{2}))?(.*)$/i.exec(
      value
    )
  if (!match) return undefined
  let hours = Number(match[2])
  const minutes = Number(match[3] ?? 0)
  const seconds = Number(match[4] ?? 0)
  const period = loose(`${match[1]}${match[5]}`)
  if (period) {
    const { am, pm } = dayPeriod(locale)
    const isPm = period === pm || period === "pm" || period === "p"
    const isAm = period === am || period === "am" || period === "a"
    if ((!isPm && !isAm) || hours < 1 || hours > 12) return undefined
    hours = (hours % 12) + (isPm ? 12 : 0)
  }
  if (hours > 23 || minutes > 59 || seconds > 59) return undefined
  return { hours, minutes, seconds }
}

const pad = (n: number) => String(n).padStart(2, "0")

/** Time of day as "HH:mm", or "HH:mm:ss" with seconds. */
export const timeOfDayToText = ({ hours, minutes, seconds }: TimeOfDay) =>
  `${pad(hours)}:${pad(minutes)}${seconds ? `:${pad(seconds)}` : ""}`

/** Reads "HH:mm[:ss]" text or a Date's time of day. */
export function toTimeOfDay(value: unknown): TimeOfDay | undefined {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return undefined
    return {
      hours: value.getHours(),
      minutes: value.getMinutes(),
      seconds: value.getSeconds(),
    }
  }
  if (typeof value !== "string") return undefined
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(value.trim())
  if (!match) return undefined
  return {
    hours: Number(match[1]),
    minutes: Number(match[2]),
    seconds: Number(match[3] ?? 0),
  }
}

/** Reads a date typed in the locale's order ("12/22/2026" in en-US, "22.12.2026" in de-DE) or ISO; `null` when empty, `undefined` when invalid. */
export function parseLocaleDate(
  text: string,
  locale: string | undefined
): Date | null | undefined {
  const value = normalize(text)
  if (value === "") return null
  const parsed = splitDate(value, locale)
  if (!parsed || parsed.rest.replace(/\.$/, "") !== "") return undefined
  return parsed.date
}

/** Reads a date and time typed in the locale's style ("12/22/2026, 2:30 PM"); a date alone is midnight. */
export function parseLocaleDateTime(
  text: string,
  locale: string | undefined
): Date | null | undefined {
  const value = normalize(text)
  if (value === "") return null
  const parsed = splitDate(value, locale)
  if (!parsed) return undefined
  if (parsed.rest === "") return parsed.date
  const time = readLocaleTime(parsed.rest, locale)
  if (!time) return undefined
  parsed.date.setHours(time.hours, time.minutes, time.seconds)
  return parsed.date
}

/** Reads a time typed in the locale's style into "HH:mm" text; `null` when empty, `undefined` when invalid. */
export function parseLocaleTime(
  text: string,
  locale: string | undefined
): string | null | undefined {
  const time = readLocaleTime(text, locale)
  return time ? timeOfDayToText(time) : time
}

const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/

/** Whether a value is a day without a time ("2026-03-04"). */
export const isDateOnly = (value: unknown): value is string =>
  typeof value === "string" && dateOnly.test(value)

/** A cell value as a date; `null` when blank or not a date. A day without a time is that day in every time zone. */
export function readDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null
  if (isDateOnly(value)) {
    return toDate(value.split("-").map(Number), [4, 2, 2], undefined) ?? null
  }
  const date =
    value instanceof Date ? value : new Date(value as string | number)
  return Number.isNaN(date.getTime()) ? null : date
}
