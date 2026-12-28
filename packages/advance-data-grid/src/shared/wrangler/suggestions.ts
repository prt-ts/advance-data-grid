import type { WranglerParams } from "@/shared/wrangler/operations"
import {
  profileWranglerColumn,
  profileWranglerTable,
} from "@/shared/wrangler/profile"
import {
  parseDate,
  parseNumber,
  valueText,
  type WranglerColumn,
  type WranglerTable,
} from "@/shared/wrangler/table"

export type WranglerSuggestionKind =
  | "duplicateRows"
  | "numbersAsText"
  | "datesAsText"
  | "extraSpaces"
  | "missingValues"
  | "mixedCase"
  | "oneValue"

/** A likely problem in the data, and the operation that fixes it. */
export interface WranglerSuggestion {
  kind: WranglerSuggestionKind
  /** Missing when it is about whole rows. */
  column?: string
  /** Rows, or values, it is about. */
  count: number
  operation: string
  params: WranglerParams
}

// enough to tell what a column holds
const sampleSize = 5_000
const mostlyShare = 0.8

function textProblems(column: WranglerColumn): WranglerSuggestion[] {
  const { name } = column
  // a mixed column's numbers count too, as text
  const values: string[] = []
  const strings: string[] = []
  for (const value of column.values) {
    if (value !== null) values.push(valueText(value, true))
    if (typeof value === "string") strings.push(value)
    if (values.length === sampleSize) break
  }
  if (!values.length) return []
  const mostly = (test: (value: string) => boolean) =>
    values.filter(test).length >= values.length * mostlyShare
  if (mostly((value) => parseNumber(value) !== null)) {
    return [
      {
        kind: "numbersAsText",
        column: name,
        count: column.values.length,
        operation: "changeType",
        params: { column: name, type: "number" },
      },
    ]
  }
  if (mostly((value) => parseDate(value) !== null)) {
    return [
      {
        kind: "datesAsText",
        column: name,
        count: column.values.length,
        operation: "changeType",
        params: { column: name, type: "date" },
      },
    ]
  }
  const found: WranglerSuggestion[] = []
  const spaced = column.values.filter(
    (value) => typeof value === "string" && value !== value.trim()
  ).length
  if (spaced) {
    found.push({
      kind: "extraSpaces",
      column: name,
      count: spaced,
      operation: "trimText",
      params: { columns: [name] },
    })
  }
  const spellings = new Map<string, Set<string>>()
  for (const value of strings) {
    // capitalizing does nothing after a leading space, so that one counts
    const word = value.trimEnd()
    const same = spellings.get(word.toLowerCase()) ?? new Set()
    spellings.set(word.toLowerCase(), same.add(word))
  }
  const mixed = [...spellings.values()].filter((same) => same.size > 1).length
  if (mixed) {
    found.push({
      kind: "mixedCase",
      column: name,
      count: mixed,
      operation: "capitalize",
      params: { columns: [name] },
    })
  }
  return found
}

function findInColumn(column: WranglerColumn): WranglerSuggestion[] {
  const { name } = column
  const profile = profileWranglerColumn(column)
  const found = column.type === "text" ? textProblems(column) : []
  if (profile.missing) {
    found.push({
      kind: "missingValues",
      column: name,
      count: profile.missing,
      operation:
        profile.missing === profile.count ? "dropColumns" : "fillMissing",
      params:
        profile.missing === profile.count
          ? { columns: [name] }
          : { column: name },
    })
  }
  if (profile.distinct === 1 && !profile.missing && profile.count > 1) {
    found.push({
      kind: "oneValue",
      column: name,
      count: profile.count,
      operation: "dropColumns",
      params: { columns: [name] },
    })
  }
  return found
}

const cache = new WeakMap<
  readonly unknown[],
  { name: string; type: string; found: WranglerSuggestion[] }
>()

/** Likely problems in one column. */
export function suggestForColumn(column: WranglerColumn): WranglerSuggestion[] {
  const { name, type, values } = column
  const cached = cache.get(values)
  if (cached?.name === name && cached.type === type) return cached.found
  const found = findInColumn(column)
  cache.set(values, { name, type, found })
  return found
}

/** Likely problems in the whole table: rows first, then column by column. */
export function suggestWranglerSteps(
  table: WranglerTable
): WranglerSuggestion[] {
  const { duplicateRows } = profileWranglerTable(table)
  return [
    ...(duplicateRows
      ? [
          {
            kind: "duplicateRows" as const,
            count: duplicateRows,
            operation: "dropDuplicates",
            params: { columns: [], keep: "first" },
          },
        ]
      : []),
    ...table.columns.flatMap(suggestForColumn),
  ]
}
