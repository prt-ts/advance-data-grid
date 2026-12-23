import {
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

export type DataGridDirection = "ltr" | "rtl"

export interface TableOptions_GridDirection {
  /** Text direction; `"rtl"` mirrors layout, pinning sides and horizontal scrolling. */
  direction?: DataGridDirection
}

export interface Table_GridDirection {
  /** The `direction` in use. */
  getDirection: () => DataGridDirection
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    gridDirectionFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridDirectionFeature: TableOptions_GridDirection
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridDirectionFeature: Table_GridDirection
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export const gridDirectionFeature: TableFeature = {
  constructTableAPIs: (table) => {
    assignTableAPIs("gridDirectionFeature", table, {
      table_getDirection: {
        fn: () =>
          (table.options as TableOptions_GridDirection).direction ?? "ltr",
      },
    })
  },
}
