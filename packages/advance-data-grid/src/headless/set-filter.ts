import type { ColumnFiltersState } from "@tanstack/react-table"

import type { AdvancedFilterModel } from "@/headless/advanced-filter"

/** One value in a Set Filter; blank cells are `null`, dates are ISO strings. */
export type SetFilterValue = string | number | boolean | null

/** A Set Filter as stored in `columnFilters` state: the values to keep. Plain JSON. */
export interface SetFilterModel {
  kind: "set"
  values: SetFilterValue[]
}

/** One entry in a Set Filter list. */
export interface SetFilterEntry {
  value: SetFilterValue
  /** The value as the column shows it; empty for blanks. */
  label: string
  /** How many rows hold the value; a Data Source may leave it out. */
  count?: number
}

/** What the Grid asks a Data Source for to fill a column's Set Filter. */
export interface DataGridSetFilterValuesRequest {
  columnId: string
  /** The other columns' filters; the column's own is left out. */
  columnFilters: ColumnFiltersState
  quickSearch: string
  advancedFilter: AdvancedFilterModel | null
  /** Aborted when the values are no longer wanted (filters changed). */
  signal: AbortSignal
}

/** A Set Filter value from a Data Source, alone or with its label and row count. */
export type DataGridSetFilterValue =
  SetFilterValue | { value: SetFilterValue; label?: string; count?: number }

export function isSetFilterModel(value: unknown): value is SetFilterModel {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { kind?: unknown }).kind === "set" &&
    Array.isArray((value as { values?: unknown }).values)
  )
}

/** The Set Filter value a cell value counts as. */
export function toSetFilterValue(value: unknown): SetFilterValue {
  if (value === null || value === undefined || value === "") return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value
  }
  return String(value)
}

/** A row's raw values from `row.getUniqueValues(columnId)`; a list gives each of its items. */
export function toRawSetFilterValues(uniqueValues: unknown): unknown[] {
  let values = Array.isArray(uniqueValues) ? uniqueValues : [uniqueValues]
  if (values.some(Array.isArray)) values = values.flat()
  if (values.length < 2) return values.length ? values : [undefined]
  const seen = new Set<SetFilterValue>()
  return values.filter((raw) => {
    const value = toSetFilterValue(raw)
    return !seen.has(value) && seen.add(value)
  })
}

/** The same values as `toRawSetFilterValues`, as a Set Filter stores them. */
export function toSetFilterValues(uniqueValues: unknown): SetFilterValue[] {
  return toRawSetFilterValues(uniqueValues).map(toSetFilterValue)
}

const compiled = new WeakMap<SetFilterModel, Set<SetFilterValue>>()

/** Whether any of a row's values is kept by the model. */
export function matchesSetFilter(
  model: SetFilterModel,
  uniqueValues: unknown
): boolean {
  let kept = compiled.get(model)
  if (!kept) {
    kept = new Set(model.values)
    compiled.set(model, kept)
  }
  return toSetFilterValues(uniqueValues).some((value) => kept.has(value))
}

const collator = new Intl.Collator(undefined, { numeric: true })

const sortable = (raw: unknown) =>
  raw instanceof Date
    ? raw.getTime()
    : typeof raw === "boolean"
      ? Number(raw)
      : raw

/** Display order: numbers, dates and booleans by value, text by label, blanks last. */
export function compareSetFilterEntries(
  a: { entry: SetFilterEntry; raw: unknown },
  b: { entry: SetFilterEntry; raw: unknown }
): number {
  if (a.entry.value === null || b.entry.value === null) {
    return a.entry.value === b.entry.value ? 0 : a.entry.value === null ? 1 : -1
  }
  const x = sortable(a.raw)
  const y = sortable(b.raw)
  if (typeof x === "number" && typeof y === "number") return x - y
  return collator.compare(a.entry.label, b.entry.label)
}
