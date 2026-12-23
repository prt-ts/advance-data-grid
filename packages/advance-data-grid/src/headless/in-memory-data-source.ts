import { compileAdvancedFilter } from "@/headless/advanced-filter"
import {
  builtInFilterTypes,
  isConditionFilterModel,
  matchesConditionFilter,
  type BuiltInFilterType,
  type FilterTypeDefinition,
} from "@/headless/filter-types"
import type {
  DataGridDataSource,
  DataGridRowsRequest,
} from "@/headless/server-row-model-feature"
import {
  isSetFilterModel,
  matchesSetFilter,
  toSetFilterValues,
  type SetFilterValue,
} from "@/headless/set-filter"

export interface InMemoryDataSourceOptions<TData> {
  /** Milliseconds each request takes, or a function of the request. */
  delay?: number | ((request: DataGridRowsRequest) => number)
  /** Milliseconds a Set Filter values request takes; `delay` when that is a number. */
  setFilterValuesDelay?: number
  /** Report the total row count; when false the Grid finds the end by a short block. Default true. */
  reportRowCount?: boolean
  /** A column's value; defaults to the row's field named by the column id. */
  getValue?: (row: TData, columnId: string) => unknown
  /** Condition Filter type per column; inferred from the values when omitted. */
  filterTypes?: Record<string, BuiltInFilterType>
}

/** A Data Source over an array that sorts, filters and pages like a server. For tests and demos. */
export function createInMemoryDataSource<TData>(
  rows: readonly TData[],
  {
    delay = 0,
    setFilterValuesDelay = typeof delay === "number" ? delay : 0,
    reportRowCount = true,
    getValue = (row, columnId) =>
      (row as Record<string, unknown> | null)?.[columnId],
    filterTypes = {},
  }: InMemoryDataSourceOptions<TData> = {}
): DataGridDataSource<TData> {
  let last: { key: string; rows: TData[] } | undefined
  const filterTypeOf = (columnId: string): BuiltInFilterType => {
    const given = filterTypes[columnId]
    if (given) return given
    for (const row of rows) {
      const value = getValue(row, columnId)
      if (value === null || value === undefined || value === "") continue
      if (typeof value === "number") return "number"
      if (typeof value === "boolean") return "boolean"
      if (value instanceof Date) return "date"
      return "text"
    }
    return "text"
  }
  const query = ({
    sorting,
    columnFilters,
    quickSearch,
    advancedFilter = null,
  }: Pick<DataGridRowsRequest, "sorting" | "columnFilters" | "quickSearch"> &
    Partial<Pick<DataGridRowsRequest, "advancedFilter">>): TData[] => {
    const key = JSON.stringify([
      sorting,
      columnFilters,
      quickSearch,
      advancedFilter,
    ])
    if (last?.key === key) return last.rows
    let result = rows.filter((row) =>
      columnFilters.every(({ id, value: filter }) => {
        const value = getValue(row, id)
        if (isSetFilterModel(filter)) return matchesSetFilter(filter, value)
        if (isConditionFilterModel(filter)) {
          return matchesConditionFilter(
            filter,
            builtInFilterTypes[filterTypeOf(id)] as FilterTypeDefinition,
            value
          )
        }
        return String(value ?? "")
          .toLowerCase()
          .includes(String(filter ?? "").toLowerCase())
      })
    )
    const advanced = compileAdvancedFilter(
      advancedFilter,
      (columnId) =>
        builtInFilterTypes[filterTypeOf(columnId)] as FilterTypeDefinition
    )
    if (advanced) {
      result = result.filter((row) =>
        advanced((columnId) => getValue(row, columnId))
      )
    }
    const search = quickSearch.trim().toLowerCase()
    if (search) {
      result = result.filter((row) =>
        Object.values(row as object).some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(search)
        )
      )
    }
    if (sorting.length) {
      result = [...result].sort((a, b) => {
        for (const { id, desc } of sorting) {
          const order = compare(getValue(a, id), getValue(b, id))
          if (order !== 0) return desc ? -order : order
        }
        return 0
      })
    }
    last = { key, rows: result }
    return result
  }
  return {
    getRows: async (request) => {
      const wait = typeof delay === "function" ? delay(request) : delay
      if (wait > 0) await sleep(wait, request.signal)
      request.signal.throwIfAborted()
      const matching = query(request)
      return {
        rows: matching.slice(request.startRow, request.endRow),
        rowCount: reportRowCount ? matching.length : undefined,
      }
    },
    getSetFilterValues: async (request) => {
      if (setFilterValuesDelay > 0) {
        await sleep(setFilterValuesDelay, request.signal)
      }
      request.signal.throwIfAborted()
      const found = new Map<SetFilterValue, { raw: unknown; count: number }>()
      for (const row of query({ ...request, sorting: [] })) {
        const raw = getValue(row, request.columnId)
        const raws = Array.isArray(raw) && raw.length ? raw : [raw]
        toSetFilterValues(raw).forEach((value, index) => {
          const entry = found.get(value)
          if (entry) entry.count++
          else found.set(value, { raw: raws[index], count: 1 })
        })
      }
      return [...found]
        .sort(([, a], [, b]) => compare(a.raw, b.raw))
        .map(([value, { count }]) => ({ value, count }))
    },
  }
}

const collator = new Intl.Collator(undefined, { numeric: true })

function compare(a: unknown, b: unknown): number {
  const blankA = a === null || a === undefined || a === ""
  const blankB = b === null || b === undefined || b === ""
  if (blankA || blankB) return blankA === blankB ? 0 : blankA ? 1 : -1
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  if (typeof a === "number" && typeof b === "number") return a - b
  if (typeof a === "boolean" && typeof b === "boolean") {
    return a === b ? 0 : a ? 1 : -1
  }
  return collator.compare(String(a), String(b))
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true }
    )
  })
}
