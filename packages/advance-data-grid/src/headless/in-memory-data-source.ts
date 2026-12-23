import { compileAdvancedFilter } from "@/headless/advanced-filter"
import type { CellChange } from "@/headless/cell-editing-feature"
import {
  builtInFilterTypes,
  isConditionFilterModel,
  matchesConditionFilter,
  type BuiltInFilterType,
  type FilterTypeDefinition,
} from "@/headless/filter-types"
import type { DataGridPivotResultColumn } from "@/headless/pivot-mode-feature"
import type {
  DataGridDataSource,
  DataGridRowsRequest,
  DataGridSaveFailure,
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
  /** Aggregations by name for Group Rows, over a column's values; merged over the built-in ones. */
  aggregations?: Record<string, (values: unknown[]) => unknown>
  /** Finds rows for `save`; the row's position as a string when omitted. */
  getRowId?: (row: TData, index: number) => string
  /** Returns an error message to refuse a change on `save`. */
  checkSave?: (change: CellChange, row: TData) => string | undefined
  /** Milliseconds each save takes. */
  saveDelay?: number
}

const numbers = (values: unknown[]) =>
  values.filter((value): value is number => typeof value === "number")

const comparable = (values: unknown[]) =>
  values.filter(
    (value) => value !== null && value !== undefined && value !== ""
  )

const builtInAggregations: Record<string, (values: unknown[]) => unknown> = {
  sum: (values) => numbers(values).reduce((sum, value) => sum + value, 0),
  mean: (values) => {
    const found = numbers(values)
    return found.length
      ? found.reduce((sum, value) => sum + value, 0) / found.length
      : undefined
  },
  count: (values) => values.length,
  min: (values) => comparable(values).sort(compare)[0],
  max: (values) => comparable(values).sort(compare).at(-1),
  first: (values) => values[0],
  last: (values) => values.at(-1),
  median: (values) => {
    const found = numbers(values).sort((a, b) => a - b)
    if (!found.length) return undefined
    const middle = Math.floor(found.length / 2)
    return found.length % 2
      ? found[middle]
      : (found[middle - 1]! + found[middle]!) / 2
  },
  uniqueCount: (values) => new Set(values).size,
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
    aggregations = {},
    getRowId = (_, index) => String(index),
    checkSave,
    saveDelay = 0,
  }: InMemoryDataSourceOptions<TData> = {}
): DataGridDataSource<TData> {
  const aggregationFns = { ...builtInAggregations, ...aggregations }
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
  const sortRows = <TRow>(
    list: TRow[],
    sorting: DataGridRowsRequest["sorting"],
    valueOf: (row: TRow, columnId: string) => unknown
  ) =>
    sorting.length
      ? [...list].sort((a, b) => {
          for (const { id, desc } of sorting) {
            const order = compare(valueOf(a, id), valueOf(b, id))
            if (order !== 0) return desc ? -order : order
          }
          return 0
        })
      : list
  // one Group Row per value of the next grouping column, in first-seen order unless sorted
  const groupRows = (
    matching: TData[],
    { grouping, groupKeys, aggregations, sorting }: DataGridRowsRequest,
    addPivotValues?: (group: Record<string, unknown>, members: TData[]) => void
  ) => {
    const columnId = grouping[groupKeys.length]!
    const groups = new Map<unknown, TData[]>()
    for (const row of matching) {
      const value = getValue(row, columnId)
      const key = value instanceof Date ? value.getTime() : value
      const members = groups.get(key)
      if (members) members.push(row)
      else groups.set(key, [row])
    }
    const result = [...groups.values()].map((members) => {
      const group: Record<string, unknown> = {
        [columnId]: getValue(members[0]!, columnId),
      }
      if (addPivotValues) addPivotValues(group, members)
      else {
        for (const [id, name] of Object.entries(aggregations)) {
          group[id] = aggregationFns[name]?.(
            members.map((row) => getValue(row, id))
          )
        }
      }
      return { group: group as TData, count: members.length }
    })
    return sortRows(
      result,
      sorting,
      ({ group }, id) => (group as Record<string, unknown>)[id]
    )
  }
  // pivot result columns (one per pivot value combination and value column, then totals) and the row fields holding them
  const pivotOf = (
    request: DataGridRowsRequest,
    matching: TData[]
  ):
    | {
        columns: DataGridPivotResultColumn[]
        addValues: (group: Record<string, unknown>, members: TData[]) => void
      }
    | undefined => {
    const { pivot, aggregations } = request
    if (!pivot) return undefined
    const keyed = new Map<string, unknown[]>()
    for (const row of matching) {
      const keys = pivot.columns.map((id) => getValue(row, id))
      const key = JSON.stringify(keys)
      if (!keyed.has(key)) keyed.set(key, keys)
    }
    const combos = [...keyed.values()].sort((a, b) => {
      for (let i = 0; i < a.length; i++) {
        const order = compare(a[i], b[i])
        if (order !== 0) return order
      }
      return 0
    })
    const field = (keys: unknown[] | null, id: string) =>
      `pivot:${keys ? JSON.stringify(keys) : "total"}:${id}`
    const columns: DataGridPivotResultColumn[] = []
    for (const keys of pivot.columns.length ? combos : []) {
      for (const id of pivot.values) {
        columns.push({ keys, valueColumnId: id, field: field(keys, id) })
      }
    }
    for (const id of pivot.values) {
      columns.push({ keys: null, valueColumnId: id, field: field(null, id) })
    }
    const aggregate = (id: string, members: TData[]) =>
      aggregationFns[aggregations[id] ?? ""]?.(
        members.map((row) => getValue(row, id))
      )
    return {
      columns,
      addValues: (group, members) => {
        for (const column of columns) {
          const keys = column.keys
          const inColumn = keys
            ? members.filter((row) =>
                pivot.columns.every((id, i) =>
                  sameValue(getValue(row, id), keys[i])
                )
              )
            : members
          if (inColumn.length) {
            group[column.field] = aggregate(column.valueColumnId, inColumn)
          }
        }
      },
    }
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
    result = sortRows(result, sorting, getValue)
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
      const pivot = pivotOf(request, query(request))
      const matching = query(request).filter((row) =>
        request.groupKeys.every((key, level) =>
          sameValue(getValue(row, request.grouping[level]!), key)
        )
      )
      if (request.groupKeys.length < request.grouping.length) {
        const groups = groupRows(matching, request, pivot?.addValues)
        const page = groups.slice(request.startRow, request.endRow)
        return {
          rows: page.map(({ group }) => group),
          childCounts: page.map(({ count }) => count),
          rowCount: reportRowCount ? groups.length : undefined,
          pivotResultColumns: pivot?.columns,
        }
      }
      if (pivot) {
        // no row groups: one row of totals
        const total: Record<string, unknown> = {}
        pivot.addValues(total, matching)
        const rows = request.startRow === 0 ? [total as TData] : []
        return {
          rows,
          rowCount: reportRowCount ? 1 : undefined,
          pivotResultColumns: pivot.columns,
        }
      }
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

const sameValue = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date
    ? a.getTime() === b.getTime()
    : Object.is(a, b)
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
