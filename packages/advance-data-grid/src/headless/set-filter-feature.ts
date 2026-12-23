import {
  assignPrototypeAPIs,
  type CellData,
  type Column,
  type Row,
  type RowData,
  type RowModel,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { formatColumnValue } from "@/headless/column-data-type-feature"
import type { DataTypeDefinition } from "@/headless/data-types"
import {
  compareSetFilterEntries,
  toSetFilterValues,
  type SetFilterEntry,
  type SetFilterValue,
} from "@/headless/set-filter"

/** The built-in filter a column's header opens. */
export type DataGridColumnFilter = "condition" | "set"

export interface ColumnDef_SetFilter {
  /** `"set"` for a Set Filter; defaults to the data type's `filter`, else `"condition"`. */
  filter?: DataGridColumnFilter
}

export interface Column_SetFilter {
  getFilterKind: () => DataGridColumnFilter
  /** Distinct values with row counts, after the other columns' filters; blanks last. */
  getSetFilterEntries: () => SetFilterEntry[]
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    setFilterFeature: TableFeature
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    setFilterFeature: ColumnDef_SetFilter
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    setFilterFeature: Column_SetFilter
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type SetFilterColumn = Column<TableFeatures, RowData> & {
  getDataTypeDefinition: () => DataTypeDefinition
  getFacetedRowModel?: () => RowModel<TableFeatures, RowData>
}
type SetFilterTable = {
  getPreFilteredRowModel: () => RowModel<TableFeatures, RowData>
  getLocale: () => string | undefined
  getText: () => unknown
}

interface EntriesCache {
  rows: unknown
  locale: string | undefined
  text: unknown
  entries: SetFilterEntry[]
}
const cache = new WeakMap<object, EntriesCache>()

function collectEntries(
  column: SetFilterColumn,
  rows: Row<TableFeatures, RowData>[]
): SetFilterEntry[] {
  const found = new Map<
    SetFilterValue,
    { entry: SetFilterEntry; raw: unknown }
  >()
  for (const row of rows) {
    const raw = row.getUniqueValues(column.id)
    const rawValues = Array.isArray(raw) && raw.length ? raw : [raw]
    toSetFilterValues(raw).forEach((value, index) => {
      const existing = found.get(value)
      if (existing) {
        existing.entry.count++
        return
      }
      const rawValue = rawValues[index]
      found.set(value, {
        entry: {
          value,
          label:
            value === null ? "" : formatColumnValue(column, row, rawValue),
          count: 1,
        },
        raw: rawValue,
      })
    })
  }
  return [...found.values()]
    .sort(compareSetFilterEntries)
    .map(({ entry }) => entry)
}

export const setFilterFeature: TableFeature = {
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("setFilterFeature", prototype, table, {
      column_getFilterKind: {
        fn: (column) =>
          (column.columnDef as ColumnDef_SetFilter).filter ??
          (column as unknown as SetFilterColumn).getDataTypeDefinition()
            .filter ??
          "condition",
      },
      column_getSetFilterEntries: {
        fn: (column) => {
          const filterColumn = column as unknown as SetFilterColumn
          const grid = column.table as unknown as SetFilterTable
          const rows = (
            filterColumn.getFacetedRowModel?.() ??
            grid.getPreFilteredRowModel()
          ).flatRows
          const locale = grid.getLocale()
          const text = grid.getText()
          const cached = cache.get(column)
          if (
            cached?.rows === rows &&
            cached.locale === locale &&
            cached.text === text
          ) {
            return cached.entries
          }
          const entries = collectEntries(filterColumn, rows)
          cache.set(column, { rows, locale, text, entries })
          return entries
        },
      },
    })
  },
}
