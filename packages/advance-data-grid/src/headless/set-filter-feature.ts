import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type Column,
  type Row,
  type RowData,
  type RowModel,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { formatColumnValue } from "@/headless/column-data-type-feature"
import {
  builtInDataTypes,
  type DataTypeDefinition,
  type DataTypeFormatContext,
} from "@/headless/data-types"
import type { DataGridText } from "@/headless/grid-text"
import type { DataGridDataSource } from "@/headless/server-row-model-feature"
import {
  compareSetFilterEntries,
  toRawSetFilterValues,
  toSetFilterValue,
  type DataGridSetFilterValue,
  type DataGridSetFilterValuesRequest,
  type SetFilterEntry,
  type SetFilterValue,
} from "@/headless/set-filter"
import { getCurrentFilters } from "@/headless/current-filters"

/** The built-in filter a column's header opens. */
export type DataGridFilterKind = "condition" | "set"

export interface ColumnDef_SetFilter {
  /** `"set"` for a Set Filter; defaults to the data type's `filter`, else `"condition"`. */
  filter?: DataGridFilterKind
}

export interface Column_SetFilter {
  getFilterKind: () => DataGridFilterKind
  /** Distinct values with row counts, after the other columns' filters; blanks last. */
  getSetFilterEntries: () => SetFilterEntry[]
  /** Whether the entries are ready; with a Data Source they load on first use. */
  getSetFilterValuesState: () => DataGridSetFilterValuesState
  /** Asks the Data Source for the values again after a failure. */
  retrySetFilterValues: () => void
}

/** Where a Set Filter's values are: ready, on their way from the Data Source, or failed. */
export type DataGridSetFilterValuesState = "loaded" | "loading" | "failed"

export interface Table_SetFilter {
  /** For `useSyncExternalStore`: called when Data Source values arrive or fail. */
  subscribeSetFilterValues: (listener: () => void) => () => void
  /** Goes up each time Set Filter values change. */
  getSetFilterValuesVersion: () => number
  /** Drops the Data Source values; they load again when a Set Filter needs them. */
  refreshSetFilterValues: () => void
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    setFilterFeature: TableFeature
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    setFilterFeature: Table_SetFilter
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    setFilterFeature: ColumnDef_SetFilter
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    setFilterFeature: Column_SetFilter
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type SetFilterColumn = Column<TableFeatures, RowData> & {
  getDataTypeDefinition: () => DataTypeDefinition
  getFacetedRowModel?: () => RowModel<TableFeatures, RowData>
}
type SetFilterTable = {
  getPreFilteredRowModel: () => RowModel<TableFeatures, RowData>
  getLocale: () => string | undefined
  getText: () => DataGridText
  getDataTypeDefinition: (name: string) => DataTypeDefinition
  options: { dataSource?: DataGridDataSource<RowData> }
  atoms: Record<string, { get: () => unknown } | undefined>
}

interface ServerValues {
  key: string
  state: DataGridSetFilterValuesState
  values: DataGridSetFilterValue[]
  controller?: AbortController
}

interface ServerValuesStore {
  columns: Map<string, ServerValues>
  listeners: Set<() => void>
  version: number
}

const stores = new WeakMap<object, ServerValuesStore>()

function storeOf(table: object): ServerValuesStore {
  let store = stores.get(table)
  if (!store) {
    store = { columns: new Map(), listeners: new Set(), version: 0 }
    stores.set(table, store)
  }
  return store
}

function notify(store: ServerValuesStore) {
  store.version++
  for (const listener of store.listeners) listener()
}

function fetchValues(
  grid: SetFilterTable,
  store: ServerValuesStore,
  record: ServerValues,
  request: Omit<DataGridSetFilterValuesRequest, "signal">
) {
  record.controller?.abort()
  const controller = new AbortController()
  record.controller = controller
  record.state = "loading"
  const current = () => record.controller === controller
  Promise.resolve()
    .then(() =>
      grid.options.dataSource!.getSetFilterValues!({
        ...request,
        signal: controller.signal,
      })
    )
    .then(
      (values) => {
        if (!current()) return
        record.state = "loaded"
        record.values = values
        record.controller = undefined
        notify(store)
      },
      () => {
        if (!current()) return
        record.state = "failed"
        record.controller = undefined
        notify(store)
      }
    )
}

// The column's Data Source values for the current filters, fetched when missing or stale.
function serverValuesOf(column: Column<TableFeatures, RowData>) {
  const grid = column.table as unknown as SetFilterTable
  const dataSource = grid.options.dataSource
  if (!dataSource?.getSetFilterValues) return undefined
  const filters = getCurrentFilters(grid)
  const request = {
    columnId: column.id,
    ...filters,
    columnFilters: filters.columnFilters.filter(({ id }) => id !== column.id),
  }
  const key = JSON.stringify(request)
  const store = storeOf(grid)
  let record = store.columns.get(column.id)
  if (record?.key === key) return record
  record?.controller?.abort()
  record = { key, state: "loading", values: [] }
  store.columns.set(column.id, record)
  fetchValues(grid, store, record, request)
  return record
}

function toServerEntries(
  column: SetFilterColumn,
  values: DataGridSetFilterValue[]
): SetFilterEntry[] {
  const grid = column.table as unknown as SetFilterTable
  const columnDef = column.columnDef as {
    dataType?: string
    formatOptions?: DataTypeFormatContext["formatOptions"]
  }
  const type = grid.getDataTypeDefinition(columnDef.dataType ?? "text")
  const context: DataTypeFormatContext = {
    locale: grid.getLocale(),
    formatOptions: columnDef.formatOptions,
    text: grid.getText(),
  }
  return values.map((item) => {
    const { value, label, count } =
      item !== null && typeof item === "object" ? item : { value: item }
    return {
      value,
      label: label ?? (value === null ? "" : type.format(value, context)),
      count,
    }
  })
}

interface EntriesCache {
  rows: unknown
  locale: string | undefined
  text: unknown
  entries: SetFilterEntry[]
}
const cache = new WeakMap<object, EntriesCache>()

function collectEntries(
  column: SetFilterColumn,
  rows: Row<TableFeatures, RowData>[]
): SetFilterEntry[] {
  const found = new Map<
    SetFilterValue,
    { entry: SetFilterEntry; raw: unknown }
  >()
  // a consumer's formatter expects the whole list, as in the cell
  const { format, dataType = "text" } = column.columnDef as {
    format?: unknown
    dataType?: string
  }
  const wholeValue =
    Boolean(format) || !Object.hasOwn(builtInDataTypes, dataType)
  for (const row of rows) {
    const isList = wholeValue && Array.isArray(row.getValue(column.id))
    for (const raw of toRawSetFilterValues(row.getUniqueValues(column.id))) {
      const value = toSetFilterValue(raw)
      const existing = found.get(value)
      if (existing) {
        existing.entry.count = (existing.entry.count ?? 0) + 1
        continue
      }
      const shown = isList ? [raw] : raw
      found.set(value, {
        entry: {
          value,
          label: value === null ? "" : formatColumnValue(column, row, shown),
          count: 1,
        },
        raw,
      })
    }
  }
  return [...found.values()]
    .sort(compareSetFilterEntries)
    .map(({ entry }) => entry)
}

export const setFilterFeature: TableFeature = {
  constructTableAPIs: (table) => {
    assignTableAPIs("setFilterFeature", table, {
      table_subscribeSetFilterValues: {
        fn: (listener: () => void) => {
          const { listeners } = storeOf(table)
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
      table_getSetFilterValuesVersion: { fn: () => storeOf(table).version },
      table_refreshSetFilterValues: {
        fn: () => {
          const store = storeOf(table)
          for (const record of store.columns.values()) {
            record.controller?.abort()
          }
          store.columns.clear()
          notify(store)
        },
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("setFilterFeature", prototype, table, {
      column_getFilterKind: {
        fn: (column) =>
          (column.columnDef as ColumnDef_SetFilter).filter ??
          (column as unknown as SetFilterColumn).getDataTypeDefinition()
            .filter ??
          "condition",
      },
      column_getSetFilterEntries: {
        fn: (column) => {
          const filterColumn = column as unknown as SetFilterColumn
          const grid = column.table as unknown as SetFilterTable
          const server = serverValuesOf(column)
          const rows =
            server?.values ??
            (
              filterColumn.getFacetedRowModel?.() ??
              grid.getPreFilteredRowModel()
            ).flatRows
          const locale = grid.getLocale()
          const text = grid.getText()
          const cached = cache.get(column)
          if (
            cached?.rows === rows &&
            cached.locale === locale &&
            cached.text === text
          ) {
            return cached.entries
          }
          const entries = server
            ? toServerEntries(filterColumn, server.values)
            : collectEntries(
                filterColumn,
                rows as Row<TableFeatures, RowData>[]
              )
          cache.set(column, { rows, locale, text, entries })
          return entries
        },
      },
      column_getSetFilterValuesState: {
        fn: (column) => serverValuesOf(column)?.state ?? "loaded",
      },
      column_retrySetFilterValues: {
        fn: (column) => {
          const record = serverValuesOf(column)
          if (record?.state !== "failed") return
          fetchValues(
            column.table as unknown as SetFilterTable,
            storeOf(column.table),
            record,
            JSON.parse(record.key)
          )
          notify(storeOf(column.table))
        },
      },
    })
  },
}
