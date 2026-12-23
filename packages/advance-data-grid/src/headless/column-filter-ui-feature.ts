import {
  assignPrototypeAPIs,
  type CellData,
  type Column,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"
import type { ReactNode } from "react"

export interface ColumnFilterUIContext<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  column: Column<TFeatures, TData, unknown>
}

export interface ColumnDef_ColumnFilterUI<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** The column's filter UI, shown in its header filter popup and the filters panel; the Condition Filter by default. */
  filterUI?: (context: ColumnFilterUIContext<TFeatures, TData>) => ReactNode
}

export interface Column_ColumnFilterUI {
  /** Filterable with a UI: its own `filterUI`, or the Condition Filter. */
  getHasFilterUI: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnFilterUIFeature: TableFeature
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    columnFilterUIFeature: ColumnDef_ColumnFilterUI<TFeatures, TData>
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnFilterUIFeature: Column_ColumnFilterUI
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type FilterUIColumn = {
  columnDef: { filterUI?: unknown }
  getCanFilter: () => boolean
  getCanConditionFilter: () => boolean
}

export const columnFilterUIFeature: TableFeature = {
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnFilterUIFeature", prototype, table, {
      column_getHasFilterUI: {
        fn: (column) => {
          const filterColumn = column as unknown as FilterUIColumn
          return filterColumn.columnDef.filterUI
            ? filterColumn.getCanFilter()
            : filterColumn.getCanConditionFilter()
        },
      },
    })
  },
}
