import {
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

export type DataGridDensity = "compact" | "normal" | "comfortable"

export interface DensityMetrics {
  rowHeight: number
  headerHeight: number
  cellPaddingInline: number
}

export const densityMetrics: Record<DataGridDensity, DensityMetrics> = {
  compact: { rowHeight: 28, headerHeight: 32, cellPaddingInline: 8 },
  normal: { rowHeight: 36, headerHeight: 40, cellPaddingInline: 12 },
  comfortable: { rowHeight: 48, headerHeight: 52, cellPaddingInline: 16 },
}

export interface TableOptions_Density {
  /** Row height and cell padding across the Grid; `"normal"` when omitted. */
  density?: DataGridDensity
}

export interface Table_Density {
  /** The `density` in use. */
  getDensity: () => DataGridDensity
  /** Row height, header height and cell padding of the density. */
  getDensityMetrics: () => DensityMetrics
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    densityFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    densityFeature: TableOptions_Density
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    densityFeature: Table_Density
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export const densityFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const density = () =>
      (table.options as TableOptions_Density).density ?? "normal"
    assignTableAPIs("densityFeature", table, {
      table_getDensity: { fn: density },
      table_getDensityMetrics: { fn: () => densityMetrics[density()] },
    })
  },
}
