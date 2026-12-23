import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type Column,
  type FilterFn,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import {
  builtInFilterTypes,
  isConditionComplete,
  isConditionFilterModel,
  matchesConditionFilter,
  type FilterTypeDefinition,
  type FilterTypeRegistry,
} from "@/headless/filter-types"
import type { DataTypeDefinition } from "@/headless/data-types"
import { isSetFilterModel, matchesSetFilter } from "@/headless/set-filter"

export interface ColumnDef_ConditionFilter {
  /** The Condition Filter type; defaults to the data type's `filterType`. */
  filterType?: string
}

export interface TableOptions_ConditionFilter {
  /** Adds filter types or replaces built-in ones by name. */
  filterTypes?: FilterTypeRegistry
}

export interface Table_ConditionFilter {
  /** A filter type's conditions and how they compare. */
  getFilterTypeDefinition: (name: string) => FilterTypeDefinition
}

export interface Column_ConditionFilter {
  /** Filterable, and filtered by the grid's own filter function (not a custom `filterFn`). */
  getCanConditionFilter: () => boolean
  getFilterType: () => string
  getFilterTypeDefinition: () => FilterTypeDefinition
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    conditionFilterFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    conditionFilterFeature: TableOptions_ConditionFilter
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    conditionFilterFeature: Table_ConditionFilter
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    conditionFilterFeature: ColumnDef_ConditionFilter
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    conditionFilterFeature: Column_ConditionFilter
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type FilterColumn = Column<TableFeatures, RowData> &
  Column_ConditionFilter & {
    getDataTypeDefinition: () => DataTypeDefinition
    getAutoFilterFn: () => FilterFn<TableFeatures, RowData> | undefined
  }
type FilterTable = {
  options: TableOptions_ConditionFilter
  getFilterTypeDefinition: (name: string) => FilterTypeDefinition
  getColumn: (id: string) => FilterColumn | undefined
}

const filterTypeName = (column: FilterColumn) =>
  (column.columnDef as ColumnDef_ConditionFilter).filterType ??
  column.getDataTypeDefinition().filterType ??
  "text"

/** Whether a column filter value would filter anything. */
export function isColumnFilterActive(
  column: Pick<Column_ConditionFilter, "getFilterTypeDefinition">,
  value: unknown
): boolean {
  if (isSetFilterModel(value)) return true
  if (isConditionFilterModel(value)) {
    const filterType = column.getFilterTypeDefinition()
    return value.conditions.some((condition) =>
      isConditionComplete(filterType, condition)
    )
  }
  return value !== undefined && value !== null && value !== ""
}

// Plain values (not a filter model) keep TanStack's `filterFn: "auto"` behaviour.
function autoFilter(
  column: FilterColumn,
  row: Row<TableFeatures, RowData>,
  columnId: string,
  value: unknown,
  addMeta: Parameters<FilterFn<TableFeatures, RowData>>[3]
) {
  const auto = column.getAutoFilterFn()
  if (!auto) return true
  return auto(row, columnId, auto.resolveFilterValue?.(value) ?? value, addMeta)
}

const dataGridFilterFn: FilterFn<TableFeatures, RowData> = (
  row: Row<TableFeatures, RowData>,
  columnId: string,
  filterValue: unknown,
  addMeta
) => {
  const column = (row.table as unknown as FilterTable).getColumn(columnId)
  if (!column) return true
  if (isSetFilterModel(filterValue)) {
    return matchesSetFilter(filterValue, row.getUniqueValues(columnId))
  }
  if (!isConditionFilterModel(filterValue)) {
    return autoFilter(column, row, columnId, filterValue, addMeta)
  }
  return matchesConditionFilter(
    filterValue,
    column.getFilterTypeDefinition(),
    row.getValue(columnId)
  )
}
dataGridFilterFn.autoRemove = (value, column) =>
  !!column && !isColumnFilterActive(column as unknown as FilterColumn, value)

export const conditionFilterFeature: TableFeature = {
  getDefaultColumnDef: <
    TFeatures extends TableFeatures,
    TData extends RowData,
  >() => ({
    filterFn: dataGridFilterFn as unknown as FilterFn<TFeatures, TData>,
  }),
  constructTableAPIs: (table) => {
    assignTableAPIs("conditionFilterFeature", table, {
      table_getFilterTypeDefinition: {
        fn: (name: string) =>
          (table.options as TableOptions_ConditionFilter).filterTypes?.[name] ??
          builtInFilterTypes[name as keyof typeof builtInFilterTypes] ??
          builtInFilterTypes.text,
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("conditionFilterFeature", prototype, table, {
      column_getCanConditionFilter: {
        fn: (column) =>
          (
            column as unknown as { getCanFilter: () => boolean }
          ).getCanFilter() && column.columnDef.filterFn === dataGridFilterFn,
      },
      column_getFilterType: {
        fn: (column) => filterTypeName(column as unknown as FilterColumn),
      },
      column_getFilterTypeDefinition: {
        fn: (column) =>
          (column.table as unknown as FilterTable).getFilterTypeDefinition(
            filterTypeName(column as unknown as FilterColumn)
          ),
      },
    })
  },
}
