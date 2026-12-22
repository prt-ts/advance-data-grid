import {
  assignPrototypeAPIs,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

export const defaultCellFlashDuration = 500

export interface ColumnDef_CellFlash {
  /** Highlights a cell briefly when new rows change its value. */
  enableCellFlash?: boolean
  /** Length of the flash in milliseconds; 500 when omitted. */
  cellFlashDuration?: number
}

export interface Column_CellFlash {
  getCanFlash: () => boolean
  getFlashDuration: () => number
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    cellFlashFeature: TableFeature
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    cellFlashFeature: ColumnDef_CellFlash
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellFlashFeature: Column_CellFlash
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export const cellFlashFeature: TableFeature = {
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellFlashFeature", prototype, table, {
      column_getCanFlash: {
        fn: (column) =>
          (column.columnDef as ColumnDef_CellFlash).enableCellFlash ?? false,
      },
      column_getFlashDuration: {
        fn: (column) =>
          (column.columnDef as ColumnDef_CellFlash).cellFlashDuration ??
          defaultCellFlashDuration,
      },
    })
  },
}
