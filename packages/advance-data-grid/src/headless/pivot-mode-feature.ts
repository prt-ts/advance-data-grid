import {
  assignPrototypeAPIs,
  assignTableAPIs,
  constructRow,
  makeStateUpdater,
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

import {
  defaultAggregationOptions,
  type AggregationFnRegistry,
  type ColumnAggregationState,
  type DataGridAggregationFn,
} from "@/headless/aggregation-feature"
import type {
  DataGridDataType,
  DataTypeDefinition,
  FormatOptions,
} from "@/headless/data-types"
import type { DataGridText } from "@/headless/grid-text"
import {
  restoreColumnIdList,
  type LayoutStateProvider,
} from "@/headless/grid-layout-feature"
import {
  compareSetFilterEntries,
  toSetFilterValue,
  type SetFilterValue,
} from "@/headless/set-filter"

/** Pivot Mode settings: row groups stay in `grouping`. Plain JSON. */
export interface PivotState {
  /** Pivot Mode is on. */
  enabled: boolean
  /** Columns whose values become new columns, outermost first. */
  columns: string[]
  /** Columns aggregated into the pivot cells, each with its own Aggregation. */
  values: string[]
}

/** What a pivot result column shows. */
export interface PivotResult {
  /** The pivot columns' values this column holds (Set Filter values); `null` for a total column. */
  values: SetFilterValue[] | null
  /** The value column it aggregates. */
  valueColumnId: string
}

export interface TableState_PivotMode {
  pivot: PivotState
}

export interface TableOptions_PivotMode {
  onPivotChange?: OnChangeFn<PivotState>
  /** Adds a total column per value column after the pivot columns (default true). */
  pivotTotals?: boolean
}

export interface ColumnDef_PivotMode {
  /** `false` keeps the column out of pivot and value columns. */
  enablePivot?: boolean
}

export interface Table_PivotMode {
  setPivot: (updater: Updater<PivotState>) => void
  /** Back to `initialState.pivot`, or to no pivot with `true`. */
  resetPivot: (defaultState?: boolean) => void
  /** True when Pivot Mode is on. */
  getIsPivotMode: () => boolean
  /** Turns Pivot Mode on or off. */
  togglePivotMode: (value?: boolean) => void
}

export interface Column_PivotMode {
  /** An accessor column that is not a pivot result and doesn't opt out. */
  getCanPivot: () => boolean
  getIsPivoted: () => boolean
  togglePivoted: (value?: boolean) => void
  getIsPivotValue: () => boolean
  togglePivotValue: (value?: boolean) => void
  /** For a column Pivot Mode made, what it shows; `undefined` for other columns. */
  getPivotResult: () => PivotResult | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    pivotModeFeature: TableFeature
  }
  interface TableState_FeatureMap {
    pivotModeFeature: TableState_PivotMode
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    pivotModeFeature: TableOptions_PivotMode
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    pivotModeFeature: Table_PivotMode
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    pivotModeFeature: ColumnDef_PivotMode
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    pivotModeFeature: Column_PivotMode
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export const pivotTotalRowId = "pivot-total"

const emptyPivot = (): PivotState => ({
  enabled: false,
  columns: [],
  values: [],
})

interface UserColumnDef {
  id?: string
  accessorKey?: unknown
  accessorFn?: (original: unknown, index: number) => unknown
  header?: unknown
  columns?: UserColumnDef[]
  dataType?: DataGridDataType
  formatOptions?: FormatOptions
  aggregationFn?: unknown
  aggregationOptions?: string[]
  enablePivot?: boolean
}

interface PivotColumnDef extends UserColumnDef {
  pivotResult?: PivotResult
}

interface PivotRow {
  id: string
  original: unknown
  index: number
  subRows: PivotRow[]
  getValue: (columnId: string) => unknown
}

interface PivotColumn extends Column_PivotMode {
  id: string
  getIsVisible: () => boolean
  accessorFn?: unknown
  columns: PivotColumn[]
  columnDef: PivotColumnDef
  table: PivotTable
  getAggregationValue?: () => unknown
}

interface PivotTable extends Table_PivotMode {
  options: TableOptions_PivotMode & {
    columns: UserColumnDef[]
    data: unknown[]
    aggregationFns?: AggregationFnRegistry
  }
  atoms: {
    pivot?: { get: () => PivotState }
    grouping?: { get: () => string[] }
    columnVisibility?: { get: () => unknown }
    columnAggregation?: { get: () => ColumnAggregationState }
  }
  initialState: { pivot?: PivotState }
  _rowModelFns: { aggregationFns?: AggregationFnRegistry }
  getCoreRowModel: () => { flatRows: PivotRow[] }
  getColumn: (id: string) => PivotColumn | undefined
  getLocale: () => string | undefined
  getText: () => DataGridText
  getDataTypeDefinition: (name: DataGridDataType) => DataTypeDefinition
  getAggregationFn: (name: string) => DataGridAggregationFn | undefined
  getAggregationLabel: (name: string) => string
  getIsServerRowModel?: () => boolean
  getServerPivotResultColumns?: () => DataGridPivotResultColumn[] | undefined
}

/** A pivot result column a Data Source returns with its rows. */
export interface DataGridPivotResultColumn {
  /** Values of the pivot columns this column holds, outermost first; `null` for a total column. */
  keys: unknown[] | null
  /** The value column it aggregates. */
  valueColumnId: string
  /** Field of each returned row that holds this column's value. */
  field: string
}

/** What a Server Row Model sends for Pivot Mode: its pivot and value columns and each value's Aggregation name. */
export function pivotRequestOf(table: object):
  | {
      columns: string[]
      values: string[]
      aggregations: Record<string, string>
    }
  | undefined {
  const grid = table as PivotTable
  const pivot = grid.atoms.pivot?.get()
  if (!pivot?.enabled) return undefined
  const userColumns = userColumnsByTable.get(grid) ?? []
  const valid = (ids: string[]) =>
    ids.filter((id) => canPivotDef(findColumnDef(userColumns, id)))
  const values = valid(pivot.values)
  const aggregations: Record<string, string> = {}
  for (const id of values) {
    const name = valueAggregation(
      grid,
      findColumnDef(userColumns, id)!,
      id,
      () => undefined
    ).name
    if (name) aggregations[id] = name
  }
  return { columns: valid(pivot.columns), values, aggregations }
}

function columnDefId(def: UserColumnDef) {
  if (def.id !== undefined) return def.id
  if (def.accessorKey !== undefined) {
    return String(def.accessorKey).replaceAll(".", "_")
  }
  return typeof def.header === "string" ? def.header : undefined
}

function findColumnDef(
  defs: ReadonlyArray<UserColumnDef>,
  id: string
): UserColumnDef | undefined {
  for (const def of defs) {
    if (columnDefId(def) === id) return def
    const found = def.columns && findColumnDef(def.columns, id)
    if (found) return found
  }
  return undefined
}

function definitionReader(def: UserColumnDef) {
  if (def.accessorFn) return def.accessorFn
  if (def.accessorKey === undefined) return undefined
  const keys = String(def.accessorKey).split(".")
  return (original: unknown) => {
    let result = original
    for (const key of keys) {
      result = (result as Record<string, unknown> | undefined)?.[key]
    }
    return result
  }
}

function canPivotDef(def: UserColumnDef | undefined) {
  return Boolean(def && definitionReader(def) && def.enablePivot !== false)
}

function headerLabel(def: UserColumnDef, id: string) {
  return typeof def.header === "string" ? def.header : id
}

// the value column's Aggregation: chosen in the UI, else its definition's, else the first one it offers
function valueAggregation(
  table: PivotTable,
  def: UserColumnDef,
  id: string,
  firstValue: () => unknown
): { name: string | undefined; fn: DataGridAggregationFn | undefined } {
  const chosen = table.atoms.columnAggregation?.get()
  let option =
    chosen && Object.hasOwn(chosen, id) ? chosen[id] : def.aggregationFn
  if (option === "auto") {
    const value = firstValue()
    option =
      typeof value === "number"
        ? "sum"
        : value instanceof Date
          ? "extent"
          : undefined
  }
  if (option && typeof option === "object" && !Array.isArray(option)) {
    return { name: undefined, fn: option as DataGridAggregationFn }
  }
  if (typeof option !== "string") {
    const offered =
      def.aggregationOptions ??
      table.getDataTypeDefinition(def.dataType ?? "text").aggregations ??
      defaultAggregationOptions
    option = offered.find((name) => table.getAggregationFn(name))
  }
  if (typeof option !== "string") return { name: undefined, fn: undefined }
  return { name: option, fn: table.getAggregationFn(option) }
}

interface PivotKey {
  values: SetFilterValue[]
  raws: unknown[]
  key: string
}

function comparePivotValues(
  a: { value: SetFilterValue; raw: unknown; label: string },
  b: { value: SetFilterValue; raw: unknown; label: string }
) {
  return compareSetFilterEntries(
    { entry: { value: a.value, label: a.label, count: 0 }, raw: a.raw },
    { entry: { value: b.value, label: b.label, count: 0 }, raw: b.raw }
  )
}

interface PivotBuild {
  deps: unknown[]
  columns: UserColumnDef[]
}

const builds = new WeakMap<object, PivotBuild>()
const builtColumns = new WeakSet<object>()
const building = new WeakSet<object>()
const userColumnsByTable = new WeakMap<object, UserColumnDef[]>()

function buildPivotColumns(
  table: PivotTable,
  userColumns: UserColumnDef[]
): UserColumnDef[] {
  const pivot = table.atoms.pivot?.get()
  if (!pivot?.enabled || building.has(table)) return userColumns
  building.add(table)
  try {
    const server = table.getIsServerRowModel?.() ?? false
    const rows = server
      ? table.getServerPivotResultColumns?.()
      : table.getCoreRowModel().flatRows
    const deps = [
      userColumns,
      pivot,
      rows,
      table.atoms.columnAggregation?.get(),
      table._rowModelFns.aggregationFns,
      table.getLocale(),
      table.getText(),
      table.options.pivotTotals,
    ]
    const previous = builds.get(table)
    if (previous && deps.every((dep, i) => dep === previous.deps[i])) {
      return previous.columns
    }
    const columns = [
      ...userColumns,
      ...(server
        ? serverPivotResultColumns(
            table,
            userColumns,
            rows as DataGridPivotResultColumn[] | undefined
          )
        : pivotResultColumns(table, userColumns, pivot, rows as PivotRow[])),
    ]
    builtColumns.add(columns)
    builds.set(table, { deps, columns })
    return columns
  } finally {
    building.delete(table)
  }
}

function pivotResultColumns(
  table: PivotTable,
  userColumns: UserColumnDef[],
  pivot: PivotState,
  rows: PivotRow[]
): UserColumnDef[] {
  const text = table.getText()
  const pivotDefs = pivot.columns
    .map((id) => ({ id, def: findColumnDef(userColumns, id) }))
    .filter((entry): entry is { id: string; def: UserColumnDef } =>
      canPivotDef(entry.def)
    )
  const valueDefs = pivot.values
    .map((id) => ({ id, def: findColumnDef(userColumns, id) }))
    .filter((entry): entry is { id: string; def: UserColumnDef } =>
      canPivotDef(entry.def)
    )
  if (valueDefs.length === 0) return []

  const readers = pivotDefs.map(({ def }) => definitionReader(def)!)
  const keys = new Map<string, PivotKey>()
  for (const row of rows) {
    const raws = readers.map((read) => read(row.original, row.index))
    const values = raws.map(toSetFilterValue)
    const key = JSON.stringify(values)
    if (!keys.has(key)) keys.set(key, { values, raws, key })
  }
  const formatValue = (depth: number, raw: unknown, value: SetFilterValue) => {
    if (value === null) return text.pivotBlank
    const { def } = pivotDefs[depth]!
    return table.getDataTypeDefinition(def.dataType ?? "text").format(raw, {
      locale: table.getLocale(),
      formatOptions: def.formatOptions,
      text,
    })
  }

  const rowKeys = new WeakMap<object, string>()
  const keyOf = (row: PivotRow) => {
    let key = rowKeys.get(row)
    if (key === undefined) {
      key = JSON.stringify(
        pivotDefs.map(({ id }) => toSetFilterValue(row.getValue(id)))
      )
      rowKeys.set(row, key)
    }
    return key
  }
  const buckets = new WeakMap<object, Map<string, PivotRow[]>>()
  const rowsFor = (rows: PivotRow[], key: string) => {
    let byKey = buckets.get(rows)
    if (!byKey) {
      byKey = new Map()
      for (const row of rows) {
        const rowKey = keyOf(row)
        const bucket = byKey.get(rowKey)
        if (bucket) bucket.push(row)
        else byKey.set(rowKey, [row])
      }
      buckets.set(rows, byKey)
    }
    return byKey.get(key) ?? []
  }

  const values = valueDefs.map(({ id, def }) => {
    const read = definitionReader(def)!
    const aggregation = valueAggregation(table, def, id, () => {
      for (const row of rows) {
        const value = read(row.original, row.index)
        if (value != null) return value
      }
      return undefined
    })
    const aggregationLabel = aggregation.name
      ? table.getAggregationLabel(aggregation.name)
      : (aggregation.fn?.label ?? "")
    return {
      id,
      def,
      aggregation: aggregation.fn,
      header: text.pivotValueHeader({
        aggregation: aggregationLabel,
        column: headerLabel(def, id),
      }),
    }
  })

  const valueColumn = (
    value: (typeof values)[number],
    key: PivotKey | null
  ): PivotColumnDef => {
    const base = value.aggregation
    return {
      id: `pivot:${key ? key.key : "total"}:${value.id}`,
      header: value.header,
      accessorFn: () => undefined,
      dataType: value.def.dataType,
      formatOptions: value.def.formatOptions,
      aggregationOptions: [],
      enablePivot: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enableGrouping: false,
      enableReordering: false,
      sortUndefined: "last",
      pivotResult: { values: key ? key.values : null, valueColumnId: value.id },
      aggregationFn: base && {
        ...base,
        merge: undefined,
        aggregate: (context: {
          rows: PivotRow[]
          getValue: (row: PivotRow) => unknown
        }) => {
          const rows = key ? rowsFor(context.rows, key.key) : context.rows
          if (rows.length === 0) return undefined
          return base.aggregate({
            ...context,
            rows,
            columnId: value.id,
            column: table.getColumn(value.id),
            getValue: (row: PivotRow) => row.getValue(value.id),
          } as never)
        },
      },
    } as PivotColumnDef
  }

  const sorted = [...keys.values()].sort((a, b) => {
    for (let depth = 0; depth < pivotDefs.length; depth++) {
      const order = comparePivotValues(
        {
          value: a.values[depth]!,
          raw: a.raws[depth],
          label: formatValue(depth, a.raws[depth], a.values[depth]!),
        },
        {
          value: b.values[depth]!,
          raw: b.raws[depth],
          label: formatValue(depth, b.raws[depth], b.values[depth]!),
        }
      )
      if (order !== 0) return order
    }
    return 0
  })

  const group = (keys: PivotKey[], depth: number): UserColumnDef[] => {
    if (depth === pivotDefs.length) {
      return values.map((value) => valueColumn(value, keys[0]!))
    }
    const children = new Map<string, PivotKey[]>()
    for (const key of keys) {
      const prefix = JSON.stringify(key.values.slice(0, depth + 1))
      const list = children.get(prefix)
      if (list) list.push(key)
      else children.set(prefix, [key])
    }
    return [...children].map(([prefix, list]) => ({
      id: `pivot:${prefix}`,
      header: formatValue(depth, list[0]!.raws[depth], list[0]!.values[depth]!),
      columns: group(list, depth + 1),
    }))
  }

  if (pivotDefs.length === 0) return values.map((v) => valueColumn(v, null))
  const result = group(sorted, 0)
  if (table.options.pivotTotals !== false) {
    result.push({
      id: "pivot:total",
      header: text.pivotTotal,
      columns: values.map((value) => valueColumn(value, null)),
    })
  }
  return result
}

// pivot columns built from the result columns a Data Source returned, in its order
function serverPivotResultColumns(
  table: PivotTable,
  userColumns: UserColumnDef[],
  results: DataGridPivotResultColumn[] | undefined
): UserColumnDef[] {
  const request = pivotRequestOf(table)
  if (!request || !results?.length) return []
  const text = table.getText()
  const pivotDefs = request.columns.map((id) => findColumnDef(userColumns, id)!)
  const formatValue = (depth: number, raw: unknown) => {
    const value = toSetFilterValue(raw)
    if (value === null) return text.pivotBlank
    const def = pivotDefs[depth]
    return table.getDataTypeDefinition(def?.dataType ?? "text").format(raw, {
      locale: table.getLocale(),
      formatOptions: def?.formatOptions,
      text,
    })
  }
  const valueColumn = (result: DataGridPivotResultColumn): PivotColumnDef => {
    const id = result.valueColumnId
    const def = findColumnDef(userColumns, id)!
    const name = request.aggregations[id]
    const values = result.keys?.map(toSetFilterValue) ?? null
    return {
      id: `pivot:${values ? JSON.stringify(values) : "total"}:${id}`,
      header: text.pivotValueHeader({
        aggregation: name ? table.getAggregationLabel(name) : "",
        column: headerLabel(def, id),
      }),
      accessorFn: (original: unknown) =>
        (original as Record<string, unknown> | undefined)?.[result.field],
      dataType: def.dataType,
      formatOptions: def.formatOptions,
      aggregationFn: name,
      aggregationOptions: [],
      enablePivot: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enableGrouping: false,
      enableReordering: false,
      enableSorting: false,
      pivotResult: { values, valueColumnId: id },
    } as PivotColumnDef
  }
  const known = results.filter(
    (result) =>
      request.values.includes(result.valueColumnId) &&
      (result.keys === null || result.keys.length === pivotDefs.length)
  )
  const group = (
    list: DataGridPivotResultColumn[],
    depth: number
  ): UserColumnDef[] => {
    if (depth === pivotDefs.length) return list.map(valueColumn)
    const children = new Map<string, DataGridPivotResultColumn[]>()
    for (const result of list) {
      const prefix = JSON.stringify(
        result.keys!.slice(0, depth + 1).map(toSetFilterValue)
      )
      const members = children.get(prefix)
      if (members) members.push(result)
      else children.set(prefix, [result])
    }
    return [...children].map(([prefix, members]) => ({
      id: `pivot:${prefix}`,
      header: formatValue(depth, members[0]!.keys![depth]),
      columns: group(members, depth + 1),
    }))
  }
  const totals = known.filter((result) => result.keys === null)
  const columns = group(
    known.filter((result) => result.keys !== null),
    0
  )
  if (totals.length === 0) return columns
  if (pivotDefs.length === 0) return [...columns, ...totals.map(valueColumn)]
  return [
    ...columns,
    {
      id: "pivot:total",
      header: text.pivotTotal,
      columns: totals.map(valueColumn),
    },
  ]
}

function getIsPivotMode(table: PivotTable) {
  return table.atoms.pivot?.get().enabled ?? false
}

function updateList(list: string[], id: string, value: boolean) {
  const has = list.includes(id)
  if (has === value) return list
  return value ? [...list, id] : list.filter((item) => item !== id)
}

/** The grouped row model in Pivot Mode: Group Rows only, or one total row when nothing is grouped. */
export function createPivotGroupedRowModel<
  TFeatures extends TableFeatures,
  TData extends RowData = RowData,
>(
  createModel: (
    table: Table<TFeatures, TData>
  ) => () => RowModel<TFeatures, TData>
) {
  return (table: Table<TFeatures, TData>) => {
    const getModel = createModel(table)
    const grid = asPivotTable(table)
    let last:
      | {
          source: RowModel<TFeatures, TData>
          model: RowModel<TFeatures, TData>
        }
      | undefined
    return () => {
      const source = getModel()
      if (!getIsPivotMode(grid) || grid.getIsServerRowModel?.()) return source
      if (last?.source === source) return last.model
      last = { source, model: pivotRowModel(table, source) }
      return last.model
    }
  }
}

type AnyRow = Row<TableFeatures, RowData> & {
  groupingColumnId?: string
  getGroupChildCount?: () => number
  leafRows?: unknown[]
}

function pivotRowModel<TFeatures extends TableFeatures, TData extends RowData>(
  table: Table<TFeatures, TData>,
  source: RowModel<TFeatures, TData>
): RowModel<TFeatures, TData> {
  const grid = asPivotTable(table)
  const grouping = grid.atoms.grouping?.get() ?? []
  const rows = source.rows as unknown as AnyRow[]
  if (grouping.length === 0) {
    if (rows.length === 0) return source
    const total = constructRow(
      table as never,
      pivotTotalRowId,
      rows[0]!.original,
      0,
      0
    ) as unknown as AnyRow
    total.groupingColumnId = pivotTotalRowId
    total.leafRows = rows
    total.subRows = []
    total.getValue = ((columnId: string) =>
      grid.getColumn(columnId)?.getAggregationValue?.()) as never
    return {
      rows: [total],
      flatRows: [total],
      rowsById: { [pivotTotalRowId]: total },
    } as unknown as RowModel<TFeatures, TData>
  }
  const flatRows: AnyRow[] = []
  const rowsById: Record<string, AnyRow> = {}
  const visit = (row: AnyRow) => {
    if (row.groupingColumnId === undefined) return
    flatRows.push(row)
    rowsById[row.id] = row
    if (
      row.subRows.some((sub) => (sub as AnyRow).groupingColumnId === undefined)
    ) {
      // counted (and cached) while the data rows are still attached
      row.getGroupChildCount?.()
      row.subRows = []
    }
    for (const sub of row.subRows) visit(sub as AnyRow)
  }
  for (const row of rows) visit(row)
  return {
    rows: source.rows,
    flatRows,
    rowsById,
  } as unknown as RowModel<TFeatures, TData>
}

const asPivotColumn = (column: unknown) => column as PivotColumn
const asPivotTable = (table: unknown) => table as PivotTable

export const pivotModeFeature: TableFeature & LayoutStateProvider = {
  layoutState: {
    pivot: {
      restore: (saved, context) => {
        if (typeof saved !== "object" || saved === null) return undefined
        const value = saved as Partial<PivotState>
        return {
          enabled: value.enabled === true,
          columns: restoreColumnIdList(value.columns, context) ?? [],
          values: restoreColumnIdList(value.values, context) ?? [],
        }
      },
    },
  },
  getInitialState: (initialState) => ({
    pivot: emptyPivot(),
    ...initialState,
  }),
  getDefaultTableOptions: (anyTable) => {
    const table = asPivotTable(anyTable)
    return {
      onPivotChange: makeStateUpdater("pivot", anyTable),
      // options.columns gains the pivot result columns, so every column memo follows Pivot Mode
      mergeOptions: (previous: object, next: object) => {
        const merged = { ...previous, ...next } as { columns: UserColumnDef[] }
        if (!builtColumns.has(merged.columns)) {
          userColumnsByTable.set(table, merged.columns)
        }
        Object.defineProperty(merged, "columns", {
          configurable: true,
          enumerable: true,
          get: () =>
            buildPivotColumns(table, userColumnsByTable.get(table) ?? []),
        })
        return merged as never
      },
    }
  },
  constructTableAPIs: (anyTable) => {
    const table = asPivotTable(anyTable)
    assignTableAPIs("pivotModeFeature", anyTable, {
      table_setPivot: {
        fn: (updater: Updater<PivotState>) =>
          table.options.onPivotChange?.(updater),
      },
      table_resetPivot: {
        fn: (defaultState?: boolean) =>
          table.setPivot(
            defaultState
              ? emptyPivot()
              : (table.initialState.pivot ?? emptyPivot())
          ),
      },
      table_getIsPivotMode: { fn: () => getIsPivotMode(table) },
      table_togglePivotMode: {
        fn: (value?: boolean) =>
          table.setPivot((old) => ({ ...old, enabled: value ?? !old.enabled })),
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("pivotModeFeature", prototype, table, {
      column_getIsVisible: {
        fn: (anyColumn) => {
          const column = asPivotColumn(anyColumn)
          const grid = column.table
          if (
            getIsPivotMode(grid) &&
            !column.columnDef.pivotResult &&
            column.columns.length === 0 &&
            !(grid.atoms.grouping?.get() ?? []).includes(column.id)
          ) {
            return false
          }
          if (column.columns.length) {
            return column.columns.some((child) => child.getIsVisible())
          }
          const visibility = grid.atoms.columnVisibility?.get() as
            Record<string, boolean> | undefined
          return visibility?.[column.id] ?? true
        },
        memoDeps: (anyColumn) => {
          const column = asPivotColumn(anyColumn)
          return [
            column.table.options.columns,
            column.table.atoms.columnVisibility?.get(),
            column.table.atoms.grouping?.get(),
            column.table.atoms.pivot?.get(),
            column.columns,
          ]
        },
      },
      column_getCanPivot: {
        fn: (anyColumn) => {
          const column = asPivotColumn(anyColumn)
          return Boolean(
            column.accessorFn &&
            !column.columnDef.pivotResult &&
            column.columnDef.enablePivot !== false
          )
        },
      },
      column_getIsPivoted: {
        fn: (anyColumn) =>
          asPivotColumn(anyColumn)
            .table.atoms.pivot?.get()
            .columns.includes(anyColumn.id) ?? false,
      },
      column_togglePivoted: {
        fn: (anyColumn, value?: boolean) => {
          const column = asPivotColumn(anyColumn)
          column.table.setPivot((old) => ({
            ...old,
            columns: updateList(
              old.columns,
              column.id,
              value ?? !old.columns.includes(column.id)
            ),
          }))
        },
      },
      column_getIsPivotValue: {
        fn: (anyColumn) =>
          asPivotColumn(anyColumn)
            .table.atoms.pivot?.get()
            .values.includes(anyColumn.id) ?? false,
      },
      column_togglePivotValue: {
        fn: (anyColumn, value?: boolean) => {
          const column = asPivotColumn(anyColumn)
          column.table.setPivot((old) => ({
            ...old,
            values: updateList(
              old.values,
              column.id,
              value ?? !old.values.includes(column.id)
            ),
          }))
        },
      },
      column_getPivotResult: {
        fn: (anyColumn) => asPivotColumn(anyColumn).columnDef.pivotResult,
      },
    })
  },
}
