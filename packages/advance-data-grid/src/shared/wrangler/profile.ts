import {
  compareValues,
  isMixed,
  rowKeys,
  valueKey,
  valueText,
  type WranglerColumn,
  type WranglerTable,
} from "@/shared/wrangler/table"

export interface WranglerValueCount {
  value: unknown
  count: number
}

export interface WranglerHistogramBin {
  from: number
  to: number
  count: number
}

/** Statistics over one column. Numbers match pandas' `describe()`. */
export interface WranglerColumnProfile {
  count: number
  missing: number
  distinct: number
  /** The most frequent values first; at most 20. */
  top: WranglerValueCount[]
  /** Smallest and largest value of number and date columns. */
  min?: unknown
  max?: unknown
  /** Number and date columns; date bins are in milliseconds. */
  histogram?: WranglerHistogramBin[]
  numbers?: {
    mean: number
    standardDeviation: number | null
    lowerQuartile: number
    median: number
    upperQuartile: number
    sum: number
    /** Values further than 1.5 times the middle half's width outside it, as in a box plot. */
    outliers: number
  }
  text?: { shortest: number; longest: number }
}

export interface WranglerTableProfile {
  rows: number
  columns: number
  missingCells: number
  rowsWithMissing: number
  duplicateRows: number
}

const binCount = 12
const topCount = 20

/** The value a share of the sorted numbers lie below, interpolated. */
export function quantile(sorted: ArrayLike<number>, share: number): number {
  const at = (sorted.length - 1) * share
  const low = Math.floor(at)
  const from = sorted[low]!
  return at === low ? from : from + (sorted[low + 1]! - from) * (at - low)
}

function histogram(sorted: ArrayLike<number>): WranglerHistogramBin[] {
  const min = sorted[0]!
  const max = sorted[sorted.length - 1]!
  if (min === max) return [{ from: min, to: max, count: sorted.length }]
  const width = (max - min) / binCount
  const bins = Array.from({ length: binCount }, (_, index) => ({
    from: min + index * width,
    to: index === binCount - 1 ? max : min + (index + 1) * width,
    count: 0,
  }))
  for (let index = 0; index < sorted.length; index++) {
    const bin = Math.floor((sorted[index]! - min) / width)
    bins[Math.min(bin, binCount - 1)]!.count++
  }
  return bins
}

function countValues(values: readonly unknown[]) {
  const counts = new Map<unknown, WranglerValueCount>()
  for (const value of values) {
    if (value === null) continue
    const key = valueKey(value)
    const entry = counts.get(key)
    if (entry) entry.count++
    else counts.set(key, { value, count: 1 })
  }
  return counts
}

const textOrNull = (value: unknown) =>
  value === null ? null : valueText(value, true)

const mostFrequent = (counts: ReadonlyMap<unknown, WranglerValueCount>) =>
  [...counts.values()]
    .sort((a, b) => b.count - a.count || compareValues(a.value, b.value))
    .slice(0, topCount)

const shownTop = new WeakMap<readonly unknown[], WranglerValueCount[]>()

/** The most frequent values as shown: a mixed column's are texts, so `1` and `"1"` are one. */
export function topShownValues(column: WranglerColumn): WranglerValueCount[] {
  const known = shownTop.get(column.values)
  if (known) return known
  if (!isMixed(column)) return profileWranglerColumn(column).top
  const top = mostFrequent(countValues(column.values.map(textOrNull)))
  shownTop.set(column.values, top)
  return top
}

function createProfile(column: WranglerColumn): WranglerColumnProfile {
  const counts = countValues(column.values)
  const missing = column.values.filter((value) => value === null).length
  const profile: WranglerColumnProfile = {
    count: column.values.length,
    missing,
    distinct: counts.size,
    top: mostFrequent(counts),
  }
  if (!counts.size) return profile
  if (column.type === "text") {
    let shortest = Infinity
    let longest = 0
    for (const { value } of counts.values()) {
      const { length } = valueText(value, true)
      shortest = Math.min(shortest, length)
      longest = Math.max(longest, length)
    }
    return { ...profile, text: { shortest, longest } }
  }
  if (column.type === "boolean") return profile
  const numbers = Float64Array.from(
    column.values.filter((value) => value !== null) as number[],
    Number
  )
    .filter(Number.isFinite)
    .sort()
  if (!numbers.length) return profile
  const min = numbers[0]!
  const max = numbers[numbers.length - 1]!
  if (column.type === "date") {
    return {
      ...profile,
      min: new Date(min),
      max: new Date(max),
      histogram: histogram(numbers),
    }
  }
  const sum = numbers.reduce((total, value) => total + value, 0)
  const mean = sum / numbers.length
  const lowerQuartile = quantile(numbers, 0.25)
  const upperQuartile = quantile(numbers, 0.75)
  const reach = (upperQuartile - lowerQuartile) * 1.5
  const squares = numbers.reduce((sum, value) => sum + (value - mean) ** 2, 0)
  return {
    ...profile,
    min,
    max,
    histogram: histogram(numbers),
    numbers: {
      mean,
      standardDeviation:
        numbers.length > 1 ? Math.sqrt(squares / (numbers.length - 1)) : null,
      lowerQuartile,
      median: quantile(numbers, 0.5),
      upperQuartile,
      sum,
      outliers: numbers.filter(
        (value) =>
          value < lowerQuartile - reach || value > upperQuartile + reach
      ).length,
    },
  }
}

const tableProfiles = new WeakMap<WranglerTable, WranglerTableProfile>()

const profiles = new WeakMap<readonly unknown[], WranglerColumnProfile>()

/** Cached per values array, so a step only costs the columns it changed. */
export function profileWranglerColumn(
  column: WranglerColumn
): WranglerColumnProfile {
  let profile = profiles.get(column.values)
  if (!profile) {
    profile = createProfile(column)
    profiles.set(column.values, profile)
  }
  return profile
}

export function profileWranglerTable(
  table: WranglerTable
): WranglerTableProfile {
  const cached = tableProfiles.get(table)
  if (cached) return cached
  const rows = table.rowIds.length
  const incomplete = new Uint8Array(rows)
  let missingCells = 0
  for (const { values } of table.columns) {
    values.forEach((value, index) => {
      if (value !== null) return
      missingCells++
      incomplete[index] = 1
    })
  }
  const profile = {
    rows,
    columns: table.columns.length,
    missingCells,
    rowsWithMissing: incomplete.reduce((sum, value) => sum + value, 0),
    duplicateRows: table.columns.length
      ? rows - new Set(rowKeys(table.columns, rows)).size
      : 0,
  }
  tableProfiles.set(table, profile)
  return profile
}
