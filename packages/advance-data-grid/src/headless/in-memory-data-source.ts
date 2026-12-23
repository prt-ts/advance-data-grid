import type { CellChange } from "@/headless/cell-editing-feature"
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
  DataGridSaveFailure,
} from "@/headless/server-row-model-feature"

export interface InMemoryDataSourceOptions<TData> {
  /** Milliseconds each request takes, or a function of the request. */
  delay?: number | ((request: DataGridRowsRequest) => number)
  /** Report the total row count; when false the Grid finds the end by a short block. Default true. */
  reportRowCount?: boolean
  /** A column's value; defaults to the row's field named by the column id. */
  getValue?: (row: TData, columnId: string) => unknown
  /** Condition Filter type per column; inferred from the values when omitted. */
  filterTypes?: Record<string, BuiltInFilterType>
  /** Finds rows for `save`; the row's position as a string when omitted. */
  getRowId?: (row: TData, index: number) => string
  /** Returns an error message to refuse a change on `save`. */
  checkSave?: (change: CellChange, row: TData) => string | undefined
  /** Milliseconds each save takes. */
  saveDelay?: number
}

/** A Data Source over an array that sorts, filters and pages like a server. For tests and demos. */
export function createInMemoryDataSource<TData>(
  rows: readonly TData[],
  {
    delay = 0,
    reportRowCount = true,
    getValue = (row, columnId) =>
      (row as Record<string, unknown> | null)?.[columnId],
    filterTypes = {},
    getRowId = (_, index) => String(index),
    checkSave,
    saveDelay = 0,
  }: InMemoryDataSourceOptions<TData> = {}
): DataGridDataSource<TData> {
  rows = [...rows]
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
  }: DataGridRowsRequest): TData[] => {
    const key = JSON.stringify([sorting, columnFilters, quickSearch])
    if (last?.key === key) return last.rows
    let result = rows.filter((row) =>
      columnFilters.every(({ id, value: filter }) => {
        const value = getValue(row, id)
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
    save: async ({ transactions }) => {
      if (saveDelay > 0) await sleep(saveDelay)
      const failures: DataGridSaveFailure[] = []
      const indexes = new Map(rows.map((row, i) => [getRowId(row, i), i]))
      const next = [...rows]
      for (const change of transactions.flatMap((t) => t.changes)) {
        const index = indexes.get(change.rowId)
        if (index === undefined) {
          failures.push({ ...ids(change), error: "Row not found" })
          continue
        }
        const error = checkSave?.(change, next[index]!)
        if (error) failures.push({ ...ids(change), error })
        else {
          next[index] = {
            ...(next[index] as object),
            [change.columnId]: change.newValue,
          } as TData
        }
      }
      rows = next
      last = undefined
      return { failures }
    },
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
  }
}

const ids = ({ rowId, columnId }: CellChange) => ({ rowId, columnId })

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

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        reject(signal?.reason)
      },
      { once: true }
    )
  })
}
