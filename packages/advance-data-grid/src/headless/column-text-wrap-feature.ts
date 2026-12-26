import {
  assignPrototypeAPIs,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

export interface ColumnDef_ColumnTextWrap {
  /** Wraps long text onto more lines instead of cutting it off; pair with `rowHeight="auto"`. */
  wrapText?: boolean
}

export interface TableOptions_ColumnTextWrap {
  /** Wraps long text in every column without its own `wrapText`; rows grow to fit unless `rowHeight` is set. */
  wrapText?: boolean
}

export interface Column_ColumnTextWrap {
  getWrapsText: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnTextWrapFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnTextWrapFeature: TableOptions_ColumnTextWrap
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    columnTextWrapFeature: ColumnDef_ColumnTextWrap
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnTextWrapFeature: Column_ColumnTextWrap
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export const columnTextWrapFeature: TableFeature = {
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnTextWrapFeature", prototype, table, {
      column_getWrapsText: {
        fn: (column) =>
          (column.columnDef as ColumnDef_ColumnTextWrap).wrapText ??
          (column.table.options as TableOptions_ColumnTextWrap).wrapText ??
          false,
      },
    })
  },
}
