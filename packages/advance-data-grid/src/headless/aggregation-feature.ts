import {
  aggregationFn_count,
  aggregationFn_extent,
  aggregationFn_first,
  aggregationFn_last,
  aggregationFn_max,
  aggregationFn_mean,
  aggregationFn_median,
  aggregationFn_min,
  aggregationFn_sum,
  aggregationFn_unique,
  aggregationFn_uniqueCount,
  assignPrototypeAPIs,
  assignTableAPIs,
  createGroupedRowModel,
  makeStateUpdater,
  type AggregationFnDef,
  type CellData,
  type OnChangeFn,
  type Row,
  type RowData,
  type RowModel,
  type Table,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type { ColumnMenuItemProvider } from "@/headless/column-menu-feature"
import type {
  DataGridDataType,
  DataTypeDefinition,
  FormatOptions,
} from "@/headless/data-types"
import type { DataGridText } from "@/headless/grid-text"
import {
  restoreColumnRecord,
  type LayoutStateProvider,
} from "@/headless/grid-layout-feature"

/** An Aggregation: TanStack's `aggregate` (and optional `merge` of subgroup results) plus how the grid shows it. */
export interface DataGridAggregationFn<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- registries mix row and value types
  TData extends RowData = any,
  TValue = unknown,
  TResult = unknown,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any feature set
> extends AggregationFnDef<any, TData, TValue, TResult> {
  /** Name in the column menu; the registry key when omitted. */
  label?: string
  /** Data type used to format the result; the column's data type when omitted (count uses `"number"`). */
  dataType?: DataGridDataType
}

export type AggregationFnRegistry = Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each Aggregation has its own value and result types
  DataGridAggregationFn<any, any, any>
>

/** The column's Aggregation chosen in the UI, by column id; `null` turns it off. */
export type ColumnAggregationState = Record<string, string | null>

export type GrandTotalRowPosition = "top" | "bottom"

export const builtInAggregationFns = {
  sum: aggregationFn_sum,
  mean: aggregationFn_mean,
  count: { ...aggregationFn_count, dataType: "number" },
  min: aggregationFn_min,
  max: aggregationFn_max,
  first: aggregationFn_first,
  last: aggregationFn_last,
  median: aggregationFn_median,
  extent: aggregationFn_extent,
  unique: aggregationFn_unique,
  uniqueCount: { ...aggregationFn_uniqueCount, dataType: "number" },
} satisfies AggregationFnRegistry

export type BuiltInAggregationFn = keyof typeof builtInAggregationFns

/** Aggregations offered in the column menu when the data type lists none. */
export const defaultAggregationOptions = ["count", "first", "last"]

export interface TableState_Aggregation {
  columnAggregation: ColumnAggregationState
}

export interface TableOptions_Aggregation {
  /** Adds Aggregations or replaces built-in ones by name. */
  aggregationFns?: AggregationFnRegistry
  /** Shows a grand-total row pinned to the top or bottom. */
  grandTotalRow?: GrandTotalRowPosition | false
  onColumnAggregationChange?: OnChangeFn<ColumnAggregationState>
}

export interface ColumnDef_Aggregation {
  /** Aggregation names offered in the column menu; the data type's list when omitted. */
  aggregationOptions?: string[]
}

export interface Table_Aggregation {
  setColumnAggregation: (updater: Updater<ColumnAggregationState>) => void
  /** The Aggregation registered under a name. */
  getAggregationFn: (name: string) => DataGridAggregationFn | undefined
  /** An Aggregation's name as shown to users. */
  getAggregationLabel: (name: string) => string
  /** Where the grand-total row is, or `null` without one. */
  getGrandTotalRowPosition: () => GrandTotalRowPosition | null
}

export interface Column_Aggregation {
  /** The registered name of the column's Aggregation, `null` when it has none, `undefined` for an inline one. */
  getAggregationName: () => string | null | undefined
  /** Sets the column's Aggregation by name; `null` turns it off. */
  setAggregation: (name: string | null) => void
  /** Names offered in the column menu. */
  getAggregationOptions: () => string[]
  /** Formats a value of this column's Aggregation, as Group Rows and the grand-total row show it. */
  formatAggregationValue: (value: unknown) => string
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    aggregationFeature: TableFeature
  }
  interface TableState_FeatureMap {
    aggregationFeature: TableState_Aggregation
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    aggregationFeature: TableOptions_Aggregation
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    aggregationFeature: Table_Aggregation
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    aggregationFeature: ColumnDef_Aggregation
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    aggregationFeature: Column_Aggregation
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AggregationOption = unknown
interface ResolvedEntry {
  aggregationFn: DataGridAggregationFn | undefined
  id: string | undefined
}
interface AggregationColumn extends Column_Aggregation {
  id: string
  accessorFn?: unknown
  table: AggregationTable
  columnDef: {
    aggregationFn?: AggregationOption
    aggregationOptions?: string[]
    dataType?: DataGridDataType
    formatOptions?: FormatOptions
  }
  getAggregationFns: () => ReadonlyArray<ResolvedEntry>
  getAutoAggregationFn: () => DataGridAggregationFn | undefined
  getIsGrouped?: () => boolean
}
interface AggregationTable extends Table_Aggregation {
  options: TableOptions_Aggregation
  atoms: {
    columnAggregation?: { get: () => ColumnAggregationState }
    grouping?: { get: () => string[] }
  }
  _rowModelFns: { aggregationFns?: AggregationFnRegistry }
  getColumn: (id: string) => AggregationColumn | undefined
  getAllFlatColumns: () => AggregationColumn[]
  getLocale: () => string | undefined
  getText: () => DataGridText
  getDataTypeDefinition: (name: DataGridDataType) => DataTypeDefinition
  getIsRowGrouping?: () => boolean
  getIsPivotMode?: () => boolean
  getIsServerRowModel?: () => boolean
}

const builtInLabels: Record<string, keyof DataGridText> = {
  sum: "aggregationSum",
  mean: "aggregationAverage",
  count: "aggregationCount",
  min: "aggregationMin",
  max: "aggregationMax",
  first: "aggregationFirst",
  last: "aggregationLast",
  median: "aggregationMedian",
}

function registryName(table: AggregationTable, fn: unknown) {
  const registry = table._rowModelFns.aggregationFns ?? {}
  for (const name in registry) if (registry[name] === fn) return name
  return undefined
}

function aggregationName(column: AggregationColumn) {
  const option = column.columnDef.aggregationFn
  if (option == null) return null
  if (option === "auto") {
    const auto = column.getAutoAggregationFn()
    return auto ? registryName(column.table, auto) : null
  }
  return typeof option === "string" ? option : undefined
}

function formatWith(
  column: AggregationColumn,
  value: unknown,
  dataType: DataGridDataType | undefined
) {
  const table = column.table
  const type = dataType ?? column.columnDef.dataType ?? "text"
  const formatValue = (item: unknown) =>
    table.getDataTypeDefinition(type).format(item, {
      locale: table.getLocale(),
      formatOptions: dataType ? undefined : column.columnDef.formatOptions,
      text: table.getText(),
    })
  if (Array.isArray(value)) return value.map(formatValue).join(" – ")
  return formatValue(value)
}

function formatAggregationValue(column: AggregationColumn, value: unknown) {
  if (value == null) return ""
  const entries = column.getAggregationFns()
  if (!Array.isArray(column.columnDef.aggregationFn)) {
    return formatWith(column, value, entries[0]?.aggregationFn?.dataType)
  }
  const keyed = value as Record<string, unknown>
  return entries
    .filter((entry) => entry.id !== undefined && keyed[entry.id] != null)
    .map(
      (entry) =>
        `${column.table.getAggregationLabel(entry.id!)}: ${formatWith(column, keyed[entry.id!], entry.aggregationFn?.dataType)}`
    )
    .join(", ")
}

function aggregationOptions(column: AggregationColumn) {
  const options =
    column.columnDef.aggregationOptions ??
    column.table.getDataTypeDefinition(column.columnDef.dataType ?? "text")
      .aggregations ??
    defaultAggregationOptions
  const configured = column.columnDef.aggregationFn
  const own =
    typeof configured === "string" && configured !== "auto" ? [configured] : []
  return [...new Set([...options, ...own])].filter((name) =>
    column.table.getAggregationFn(name)
  )
}

const installed = new WeakSet<object>()

// the Aggregation chosen in the UI wins over the column definition's
function installChosenAggregation(column: AggregationColumn) {
  if (installed.has(column)) return
  installed.add(column)
  const configured = column.columnDef.aggregationFn
  Object.defineProperty(column.columnDef, "aggregationFn", {
    configurable: true,
    enumerable: true,
    get: () => {
      const chosen = column.table.atoms.columnAggregation?.get()
      return chosen && Object.hasOwn(chosen, column.id)
        ? chosen[column.id]
        : configured
    },
  })
}

/** The stock grouped row model, recomputing Group Row Aggregations when the chosen Aggregations or the registry change. */
export function createAggregatedGroupedRowModel<
  TFeatures extends TableFeatures,
  TData extends RowData = RowData,
>() {
  const createModel = createGroupedRowModel<TFeatures, TData>()
  return (table: Table<TFeatures, TData>) => {
    const getModel = createModel(table)
    const grid = table as unknown as AggregationTable
    let last:
      | {
          source: RowModel<TFeatures, TData>
          deps: unknown[]
          model: RowModel<TFeatures, TData>
        }
      | undefined
    return () => {
      const source = getModel()
      const deps = [
        grid.atoms.columnAggregation?.get(),
        grid._rowModelFns.aggregationFns,
      ]
      if (last && last.source === source) {
        if (deps.every((dep, i) => dep === last!.deps[i])) return last.model
        for (const row of source.flatRows) {
          ;(
            row as Row<TFeatures, TData> & { _aggregationValuesCache?: unknown }
          )._aggregationValuesCache = undefined
        }
        last = { source, deps, model: { ...source } }
        return last.model
      }
      last = { source, deps, model: source }
      return source
    }
  }
}

export const aggregationFeature: TableFeature &
  ColumnMenuItemProvider &
  LayoutStateProvider = {
  layoutState: {
    columnAggregation: {
      restore: (saved, context) => {
        const record = restoreColumnRecord(saved, context)
        return (
          record &&
          Object.fromEntries(
            Object.entries(record).filter(
              ([, name]) => name === null || typeof name === "string"
            )
          )
        )
      },
    },
  },
  getInitialState: (initialState) => ({
    columnAggregation: {},
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onColumnAggregationChange: makeStateUpdater("columnAggregation", table),
  }),
  getDefaultColumnDef: () => ({
    aggregatedCell: ({
      cell,
    }: {
      cell: { column: unknown; getValue: () => unknown }
    }) =>
      (cell.column as AggregationColumn).formatAggregationValue(
        cell.getValue()
      ),
  }),
  initColumnInstanceData: (column) =>
    installChosenAggregation(column as unknown as AggregationColumn),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as AggregationTable
    const builtIns = table._rowModelFns.aggregationFns ?? {}
    let lastOption: AggregationFnRegistry | undefined
    let merged = builtIns
    Object.defineProperty(table._rowModelFns, "aggregationFns", {
      configurable: true,
      enumerable: true,
      get: () => {
        const option = table.options.aggregationFns
        if (option !== lastOption) {
          lastOption = option
          merged = option ? { ...builtIns, ...option } : builtIns
        }
        return merged
      },
    })
    assignTableAPIs("aggregationFeature", anyTable, {
      table_setColumnAggregation: {
        fn: (updater: Updater<ColumnAggregationState>) =>
          table.options.onColumnAggregationChange?.(updater),
      },
      table_getAggregationFn: {
        fn: (name: string) => table._rowModelFns.aggregationFns?.[name],
      },
      table_getAggregationLabel: {
        fn: (name: string) => {
          const label = table.getAggregationFn(name)?.label
          if (label) return label
          const key = builtInLabels[name]
          const text = key ? table.getText()[key] : undefined
          return typeof text === "string" ? text : name
        },
      },
      table_getGrandTotalRowPosition: {
        fn: () => {
          const option = table.options.grandTotalRow
          if (option !== undefined) return option || null
          // Pivot Mode shows column totals under its Group Rows
          return table.getIsPivotMode?.() &&
            table.getIsRowGrouping?.() &&
            !table.getIsServerRowModel?.()
            ? "bottom"
            : null
        },
      },
    })
    // columns an earlier feature built during construction missed initColumnInstanceData
    for (const column of table.getAllFlatColumns()) {
      installChosenAggregation(column)
    }
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("aggregationFeature", prototype, table, {
      column_getAggregationName: {
        fn: (column) => aggregationName(column as unknown as AggregationColumn),
      },
      column_setAggregation: {
        fn: (column, name: string | null) =>
          (column.table as unknown as AggregationTable).setColumnAggregation(
            (old) => ({ ...old, [column.id]: name })
          ),
      },
      column_getAggregationOptions: {
        fn: (column) =>
          aggregationOptions(column as unknown as AggregationColumn),
      },
      column_formatAggregationValue: {
        fn: (column, value: unknown) =>
          formatAggregationValue(column as unknown as AggregationColumn, value),
      },
    })
  },
  getColumnMenuItems: ({ column: anyColumn }) => {
    const column = anyColumn as unknown as AggregationColumn
    const table = column.table
    if (!column.accessorFn || column.getIsGrouped?.()) return []
    if (!table.getIsRowGrouping?.() && !table.getGrandTotalRowPosition()) {
      return []
    }
    const options = column.getAggregationOptions()
    if (options.length === 0) return []
    const current = column.getAggregationName()
    const text = table.getText()
    return [
      {
        id: "aggregation",
        label: text.columnMenuAggregation,
        group: "aggregation",
        items: [
          {
            id: "aggregation:none",
            label: text.aggregationNone,
            checked: current === null,
            onSelect: () => column.setAggregation(null),
          },
          ...options.map((name) => ({
            id: `aggregation:${name}`,
            label: table.getAggregationLabel(name),
            checked: current === name,
            onSelect: () => column.setAggregation(name),
          })),
        ],
      },
    ]
  },
}
