import {
  assignPrototypeAPIs,
  assignTableAPIs,
  constructRow,
  createFilteredRowModel,
  functionalUpdate,
  makeStateUpdater,
  tableMemo,
  type CellData,
  type Column,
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
  compileAdvancedFilter,
  getActiveAdvancedFilter,
  isAdvancedFilterModel,
  type AdvancedFilterColumnResolver,
  type AdvancedFilterMatcher,
  type AdvancedFilterModel,
  type AdvancedFilterNode,
} from "@/headless/advanced-filter"
import type { FilterTypeDefinition } from "@/headless/filter-types"
import type { LayoutStateProvider } from "@/headless/grid-layout-feature"

export interface TableState_AdvancedFilter {
  /** A row shows only when it passes every column filter, Quick Search and this. */
  advancedFilter: AdvancedFilterModel | null
}

export interface TableOptions_AdvancedFilter {
  /** Set `false` to turn the Advanced Filter off for every column. */
  enableAdvancedFilter?: boolean
  onAdvancedFilterChange?: OnChangeFn<AdvancedFilterModel | null>
}

export interface ColumnDef_AdvancedFilter {
  /** Set `false` to leave the column out of the Advanced Filter. */
  enableAdvancedFilter?: boolean
}

export interface Table_AdvancedFilter<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  setAdvancedFilter: (updater: Updater<AdvancedFilterModel | null>) => void
  /** Back to `initialState.advancedFilter`, or to none with `true`. */
  resetAdvancedFilter: (defaultState?: boolean) => void
  /** Whether the Advanced Filter has at least one complete condition. */
  getIsAdvancedFiltered: () => boolean
  /** The Advanced Filter without unfinished conditions or empty groups, e.g. to send to a server. */
  getActiveAdvancedFilter: () => AdvancedFilterModel | null
  /** Columns the Advanced Filter can use, in column order. */
  getAdvancedFilterColumns: () => Column<TFeatures, TData>[]
}

export interface Column_AdvancedFilter {
  getCanAdvancedFilter: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    advancedFilterFeature: TableFeature
  }
  interface TableState_FeatureMap {
    advancedFilterFeature: TableState_AdvancedFilter
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    advancedFilterFeature: TableOptions_AdvancedFilter
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    advancedFilterFeature: Table_AdvancedFilter<TFeatures, TData>
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    advancedFilterFeature: ColumnDef_AdvancedFilter
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    advancedFilterFeature: Column_AdvancedFilter
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type FilterColumn = Column<TableFeatures, RowData> &
  Column_AdvancedFilter & {
    getFilterTypeDefinition: () => FilterTypeDefinition
  }
type AdvancedFilterTable = Table_AdvancedFilter & {
  options: TableOptions_AdvancedFilter & {
    initialState?: Partial<TableState_AdvancedFilter>
    filterTypes?: unknown
    columns?: unknown
    filterFromLeafRows?: boolean
    maxLeafRowFilterDepth?: number
  }
  atoms: { advancedFilter?: { get: () => AdvancedFilterModel | null } }
  getColumn: (id: string) => FilterColumn | undefined
  getAllLeafColumns: () => FilterColumn[]
}

const columnResolver =
  (table: AdvancedFilterTable): AdvancedFilterColumnResolver =>
  (id) => {
    const column = table.getColumn(id)
    return column?.getCanAdvancedFilter()
      ? column.getFilterTypeDefinition()
      : undefined
  }

function advancedFilterMatcher(
  table: AdvancedFilterTable
): AdvancedFilterMatcher | null {
  return compileAdvancedFilter(
    table.atoms.advancedFilter?.get(),
    columnResolver(table)
  )
}

/** Drops conditions on columns the Grid no longer has. */
function restoreAdvancedFilter(
  saved: unknown,
  columnIds: ReadonlySet<string>
): AdvancedFilterModel | null | undefined {
  if (saved === null) return null
  if (!isAdvancedFilterModel(saved)) return undefined
  const keep = (node: AdvancedFilterNode): AdvancedFilterNode | null => {
    if (node.kind === "condition") {
      return columnIds.has(node.columnId) ? node : null
    }
    if (node.kind !== "group" || !Array.isArray(node.children)) return null
    const children = node.children
      .map(keep)
      .filter((child): child is AdvancedFilterNode => child !== null)
    return { ...node, children }
  }
  return keep(saved) as AdvancedFilterModel
}

export const advancedFilterFeature: TableFeature & LayoutStateProvider = {
  layoutState: {
    advancedFilter: {
      restore: (saved, context) =>
        restoreAdvancedFilter(saved, context.columnIds),
    },
  },
  getInitialState: (initialState) => ({
    advancedFilter: null,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onAdvancedFilterChange: makeStateUpdater("advancedFilter", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as AdvancedFilterTable
    assignTableAPIs("advancedFilterFeature", anyTable, {
      table_setAdvancedFilter: {
        fn: (updater: Updater<AdvancedFilterModel | null>) =>
          table.options.onAdvancedFilterChange?.((old) =>
            functionalUpdate(updater, old)
          ),
      },
      table_resetAdvancedFilter: {
        fn: (defaultState?: boolean) =>
          table.setAdvancedFilter(
            defaultState
              ? null
              : (table.options.initialState?.advancedFilter ?? null)
          ),
      },
      table_getIsAdvancedFiltered: {
        fn: () => advancedFilterMatcher(table) !== null,
      },
      table_getActiveAdvancedFilter: {
        fn: () =>
          getActiveAdvancedFilter(
            table.atoms.advancedFilter?.get(),
            columnResolver(table)
          ),
      },
      table_getAdvancedFilterColumns: {
        fn: () =>
          table
            .getAllLeafColumns()
            .filter((column) => column.getCanAdvancedFilter()),
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("advancedFilterFeature", prototype, table, {
      column_getCanAdvancedFilter: {
        fn: (column) => {
          const options = (column.table as unknown as AdvancedFilterTable)
            .options
          return (
            !!column.accessorFn &&
            options.enableAdvancedFilter !== false &&
            (column.columnDef as ColumnDef_AdvancedFilter)
              .enableAdvancedFilter !== false
          )
        },
      },
    })
  },
}

type AnyRow = Row<TableFeatures, RowData>

function filterRows(
  table: AdvancedFilterTable,
  rowModel: RowModel<TableFeatures, RowData>,
  matches: AdvancedFilterMatcher
): RowModel<TableFeatures, RowData> {
  const flatRows: AnyRow[] = []
  const rowsById: Record<string, AnyRow> = {}
  const maxDepth = table.options.maxLeafRowFilterDepth ?? 100
  const fromLeafRows = table.options.filterFromLeafRows
  const passes = (row: AnyRow) => matches((id) => row.getValue(id))
  const index = (rows: AnyRow[]) => {
    for (const row of rows) {
      flatRows.push(row)
      rowsById[row.id] = row
      if (row.subRows.length) index(row.subRows)
    }
  }
  const visit = (rows: AnyRow[], depth: number): AnyRow[] => {
    const kept: AnyRow[] = []
    for (const row of rows) {
      const descend = row.subRows.length > 0 && depth < maxDepth
      let subRows = row.subRows
      if (fromLeafRows) {
        if (descend) subRows = visit(row.subRows, depth + 1)
        if (!(descend && subRows.length) && !passes(row)) continue
      } else {
        if (!passes(row)) continue
        if (descend) subRows = visit(row.subRows, depth + 1)
      }
      if (subRows === row.subRows) {
        kept.push(row)
        continue
      }
      const clone = constructRow(
        row.table,
        row.id,
        row.original,
        row.index,
        row.depth,
        subRows,
        row.parentId
      ) as unknown as AnyRow
      kept.push(clone)
    }
    return kept
  }
  const rows = visit(rowModel.rows, 0)
  index(rows)
  return { rows, flatRows, rowsById }
}

/** Stock column filters and Quick Search, then the Advanced Filter: a row must pass all of them. */
export function createAdvancedFilteredRowModel() {
  return <TFeatures extends TableFeatures, TData extends RowData>(
    table: Table<TFeatures, TData>
  ): (() => RowModel<TFeatures, TData>) => {
    const grid = table as unknown as AdvancedFilterTable
    const stock = createFilteredRowModel<TFeatures, TData>()(table)
    return tableMemo({
      feature: "advancedFilterFeature" as keyof TFeatures & string,
      table,
      fnName: "table.getFilteredRowModel",
      memoDeps: () => [
        stock(),
        grid.atoms.advancedFilter?.get(),
        grid.options.columns,
        grid.options.filterTypes,
      ],
      fn: (rowModel: RowModel<TFeatures, TData>) => {
        const matches = advancedFilterMatcher(grid)
        if (!matches || !rowModel.rows.length) return rowModel
        return filterRows(
          grid,
          rowModel as unknown as RowModel<TableFeatures, RowData>,
          matches
        ) as unknown as RowModel<TFeatures, TData>
      },
    })
  }
}
