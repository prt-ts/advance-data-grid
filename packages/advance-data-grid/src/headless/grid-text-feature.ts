import {
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { defaultDataGridText, type DataGridText } from "@/headless/grid-text"

export interface TableOptions_GridText {
  /** Replaces built-in text, e.g. for translation; missing keys stay English. */
  text?: Partial<DataGridText>
}

export interface Table_GridText {
  /** The Grid's words, with the `text` option applied. */
  getText: () => DataGridText
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    gridTextFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridTextFeature: TableOptions_GridText
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridTextFeature: Table_GridText
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export const gridTextFeature: TableFeature = {
  constructTableAPIs: (table) => {
    let source: Partial<DataGridText> | undefined
    let merged: DataGridText = defaultDataGridText
    assignTableAPIs("gridTextFeature", table, {
      table_getText: {
        fn: () => {
          const text = (table.options as TableOptions_GridText).text
          if (!text) return defaultDataGridText
          if (text !== source) {
            source = text
            merged = { ...defaultDataGridText, ...text }
          }
          return merged
        },
      },
    })
  },
}
