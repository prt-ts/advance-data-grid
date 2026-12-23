import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type Column,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"
import type { ReactNode } from "react"

import type {
  DataGridDataType,
  DataGridSkeletonKind,
  DataTypeDefinition,
} from "@/headless/data-types"

export type DataGridEmptyReason = "no-rows" | "no-matches"

export interface SkeletonCellContext<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  column: Column<TFeatures, TData>
  rowIndex: number
}

export interface ColumnDef_LoadingSkeleton<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** The Loading Skeleton cell: a kind, or a renderer for custom cells. Defaults to the data type's kind. */
  skeleton?:
    | DataGridSkeletonKind
    | ((context: SkeletonCellContext<TFeatures, TData>) => ReactNode)
}

export interface TableOptions_LoadingSkeleton {
  /** Shows the Loading Skeleton in place of rows. */
  loading?: boolean
  /** Skeleton rows drawn while loading; 30 when omitted. */
  skeletonRowCount?: number
}

export interface Table_LoadingSkeleton {
  getIsLoading: () => boolean
  getSkeletonRowCount: () => number
  /** Why the grid shows no rows, or null when it shows rows or is loading. */
  getEmptyReason: () => DataGridEmptyReason | null
  /** Clears column filters, the global filter and the Advanced Filter, whichever are registered. */
  clearAllFilters: () => void
}

export interface Column_LoadingSkeleton {
  getSkeletonKind: () => DataGridSkeletonKind
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    loadingSkeletonFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    loadingSkeletonFeature: TableOptions_LoadingSkeleton
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    loadingSkeletonFeature: Table_LoadingSkeleton
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    loadingSkeletonFeature: ColumnDef_LoadingSkeleton<TFeatures, TData>
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    loadingSkeletonFeature: Column_LoadingSkeleton
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyLoadingTable = {
  options: TableOptions_LoadingSkeleton
  getCoreRowModel: () => { rows: unknown[] }
  getRowModel: () => { rows: unknown[] }
  getDataTypeDefinition: (name: DataGridDataType) => DataTypeDefinition
  resetColumnFilters?: (defaultState?: boolean) => void
  resetGlobalFilter?: (defaultState?: boolean) => void
  getIsServerRowModel?: () => boolean
  getServerEmptyReason?: () => DataGridEmptyReason | null
  resetAdvancedFilter?: (defaultState?: boolean) => void
}

export const loadingSkeletonFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as AnyLoadingTable
    assignTableAPIs("loadingSkeletonFeature", table, {
      table_getIsLoading: { fn: () => grid.options.loading ?? false },
      table_getSkeletonRowCount: {
        fn: () => grid.options.skeletonRowCount ?? 30,
      },
      table_getEmptyReason: {
        fn: () => {
          if (grid.options.loading) return null
          if (grid.getIsServerRowModel?.()) {
            return grid.getServerEmptyReason?.() ?? null
          }
          if (grid.getRowModel().rows.length > 0) return null
          return grid.getCoreRowModel().rows.length > 0
            ? "no-matches"
            : "no-rows"
        },
      },
      table_clearAllFilters: {
        fn: () => {
          grid.resetColumnFilters?.(true)
          grid.resetGlobalFilter?.(true)
          grid.resetAdvancedFilter?.(true)
        },
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("loadingSkeletonFeature", prototype, table, {
      column_getSkeletonKind: {
        fn: (column) => {
          const columnDef = column.columnDef as {
            skeleton?: unknown
            dataType?: DataGridDataType
          }
          if (typeof columnDef.skeleton === "string") {
            return columnDef.skeleton as DataGridSkeletonKind
          }
          return (
            (column.table as unknown as AnyLoadingTable).getDataTypeDefinition(
              columnDef.dataType ?? "text"
            ).skeleton ?? "text"
          )
        },
      },
    })
  },
}
