import {
  columnFilteringFeature,
  columnGroupingFeature,
  filterFn_includesString,
  filterFn_inNumberRange,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
} from "@tanstack/react-table"

// Shared by the main thread and the worker, so everything here must be thread-portable.

export const rowCount = 100_000
export const columnCount = 100

export type BenchmarkRow = Record<string, string | number>

export const processingFeatures = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  columnGroupingFeature,
  sortFns: { basic: sortFn_basic, alphanumeric: sortFn_alphanumeric },
  filterFns: {
    includesString: filterFn_includesString,
    inNumberRange: filterFn_inNumberRange,
  },
})

export function createBenchmarkRows(): BenchmarkRow[] {
  return Array.from({ length: rowCount }, (_, index) => {
    const row: BenchmarkRow = {
      c1: `Group ${(index % 20) + 1}`,
      c2: `Item ${index}`,
    }
    for (let column = 3; column <= columnCount; column++) {
      row[`c${column}`] = (index * 7919 + column * 104_729) % rowCount
    }
    return row
  })
}

// Plain accessor columns with auto fns: numbers sort numerically, text filters by "includes".
export const benchmarkColumns = Array.from(
  { length: columnCount },
  (_, index) => ({
    id: `c${index + 1}`,
    accessorKey: `c${index + 1}`,
    header: `Column ${index + 1}`,
  })
)

export const benchmarkOperations = {
  Sort: { sorting: [{ id: "c3", desc: true }] },
  Filter: { columnFilters: [{ id: "c2", value: "7" }] },
  Group: { grouping: ["c1"] },
} as const

export type BenchmarkOperation = keyof typeof benchmarkOperations
