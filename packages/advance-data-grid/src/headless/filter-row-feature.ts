import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

export interface TableOptions_FilterRow {
  /** Shows a Filter Row of compact filter inputs under the column headers. */
  enableFilterRow?: boolean
}

export interface ColumnDef_FilterRow {
  /** `false` leaves this column's Filter Row cell empty. */
  enableFilterRow?: boolean
}

export interface Table_FilterRow {
  /** Whether the Filter Row shows. */
  getHasFilterRow: () => boolean
}

export interface Column_FilterRow {
  /** The Filter Row is on and this column takes a Condition Filter from it. */
  getCanFilterRow: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    filterRowFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    filterRowFeature: TableOptions_FilterRow
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    filterRowFeature: Table_FilterRow
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    filterRowFeature: ColumnDef_FilterRow
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    filterRowFeature: Column_FilterRow
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type FilterRowColumn = {
  columnDef: ColumnDef_FilterRow
  table: Table_FilterRow
  getCanConditionFilter: () => boolean
}

export const filterRowFeature: TableFeature = {
  constructTableAPIs: (table) => {
    assignTableAPIs("filterRowFeature", table, {
      table_getHasFilterRow: {
        fn: () => !!(table.options as TableOptions_FilterRow).enableFilterRow,
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("filterRowFeature", prototype, table, {
      column_getCanFilterRow: {
        fn: (column) => {
          const col = column as unknown as FilterRowColumn
          return (
            col.table.getHasFilterRow() &&
            col.columnDef.enableFilterRow !== false &&
            col.getCanConditionFilter()
          )
        },
      },
    })
  },
}
