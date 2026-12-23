import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type Column,
  type Row,
  type RowData,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"
import type { ReactNode } from "react"

import { getDefaultToggleColumn } from "@/headless/toggle-column"

export interface DetailRowContext<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  row: Row<TFeatures, TData>
}

export interface TableOptions_DetailRow<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** Draws the Detail Row under an expanded row; setting it turns Detail Rows on. */
  renderDetailRow?: (context: DetailRowContext<TFeatures, TData>) => ReactNode
  /** Which rows have a Detail Row; every row when omitted. */
  getRowHasDetail?: (row: Row<TFeatures, TData>) => boolean
  /** The column that shows the expand button; the first visible data column that isn't grouped when omitted. */
  detailToggleColumnId?: string
}

export interface Table_DetailRow {
  /** True when `renderDetailRow` is set. */
  getHasDetailRows: () => boolean
}

export interface Row_DetailRow {
  /** False for pinned rows and group rows. */
  getHasDetailRow: () => boolean
  /** True when the row has a Detail Row and is expanded. */
  getIsDetailRowOpen: () => boolean
}

export interface Cell_DetailRow {
  /** True when this cell shows the button that opens its row's Detail Row. */
  getIsDetailToggleCell: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    detailRowFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    detailRowFeature: TableOptions_DetailRow<TFeatures, TData>
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    detailRowFeature: Table_DetailRow
  }
  interface Row_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    detailRowFeature: Row_DetailRow
  }
  interface Cell_FeatureMap {
    detailRowFeature: Cell_DetailRow
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyRow = Row<TableFeatures, RowData>
type DetailRowTable = Table<TableFeatures, RowData> & {
  options: TableOptions_DetailRow<TableFeatures, RowData> & {
    enableExpanding?: boolean
  }
  getVisibleLeafColumns?: () => Column<TableFeatures, RowData>[]
}
type DetailRow = AnyRow & { getIsExpanded: () => boolean }
type PinnableRow = AnyRow & { getIsPinned?: () => false | "top" | "bottom" }
type GroupableRow = AnyRow & { getIsGrouped?: () => boolean }

// pinned rows sit outside the scrolled rows, so they have no Detail Row;
// a group row stands for many rows, and expanding it shows those
const hasDetailRow = (row: AnyRow) => {
  const { options } = row.table as unknown as DetailRowTable
  return Boolean(
    options.renderDetailRow &&
    !(row as PinnableRow).getIsPinned?.() &&
    !(row as GroupableRow).getIsGrouped?.() &&
    (options.getRowHasDetail?.(row) ?? true)
  )
}

export const detailRowFeature: TableFeature = {
  getDefaultTableOptions: <
    TFeatures extends TableFeatures,
    TData extends RowData,
  >(
    table: Table<TFeatures, TData>
  ) => {
    const grid = table as unknown as DetailRowTable
    return {
      // new `data` (a drag, an edit) keeps rows open, by row id
      autoResetExpanded: false,
      getRowCanExpand: (row: Row<TFeatures, TData>) =>
        hasDetailRow(row as unknown as AnyRow) ||
        ((grid.options.enableExpanding ?? true) && row.subRows.length > 0),
    }
  },
  constructTableAPIs: (table) => {
    const grid = table as unknown as DetailRowTable
    assignTableAPIs("detailRowFeature", table, {
      table_getHasDetailRows: {
        fn: () => Boolean(grid.options.renderDetailRow),
      },
    })
  },
  assignRowPrototype: (prototype, table) => {
    assignPrototypeAPIs("detailRowFeature", prototype, table, {
      row_getHasDetailRow: { fn: (row) => hasDetailRow(row) },
      row_getIsDetailRowOpen: {
        fn: (row) => hasDetailRow(row) && (row as DetailRow).getIsExpanded(),
      },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("detailRowFeature", prototype, table, {
      cell_getIsDetailToggleCell: {
        fn: (cell) => {
          const grid = cell.table as unknown as DetailRowTable
          if (!grid.options.renderDetailRow) return false
          const columnId =
            grid.options.detailToggleColumnId ??
            getDefaultToggleColumn(
              grid.getVisibleLeafColumns?.() ?? grid.getAllLeafColumns()
            )?.id
          return cell.column.id === columnId
        },
      },
    })
  },
}
