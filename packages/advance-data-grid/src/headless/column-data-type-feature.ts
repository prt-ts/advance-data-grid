import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type Column,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import {
  builtInDataTypes,
  type DataGridDataType,
  type DataTypeDefinition,
  type DataTypeRegistry,
  type FormatOptions,
} from "@/headless/data-types"
import type { DataGridText } from "@/headless/grid-text"

export interface CellFormatContext<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  row: Row<TFeatures, TData>
  locale: string | undefined
}

export interface ColumnDef_ColumnDataType<
  TFeatures extends TableFeatures,
  TData extends RowData,
  TValue extends CellData,
> {
  /** Sets the default formatter and alignment; `"text"` when omitted. */
  dataType?: DataGridDataType
  /** Passed to the data type's `Intl` formatter, e.g. `{ currency: "EUR" }`. */
  formatOptions?: FormatOptions
  /** Replaces the data type's formatter for this column. */
  format?: (
    value: TValue,
    context: CellFormatContext<TFeatures, TData>
  ) => string
}

export interface TableOptions_ColumnDataType {
  /** BCP 47 locale for formatting; the user's locale when omitted. */
  locale?: string
  /** Adds data types or replaces built-in ones by name. */
  dataTypes?: DataTypeRegistry
}

export interface Table_ColumnDataType {
  /** The `locale` option. */
  getLocale: () => string | undefined
  /** A data type's formatting, filter and editor. */
  getDataTypeDefinition: (name: DataGridDataType) => DataTypeDefinition
}

export interface Column_ColumnDataType {
  getDataType: () => DataGridDataType
  getDataTypeDefinition: () => DataTypeDefinition
}

export interface Cell_ColumnDataType {
  getFormattedValue: () => string
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnDataTypeFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnDataTypeFeature: TableOptions_ColumnDataType
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnDataTypeFeature: Table_ColumnDataType
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    columnDataTypeFeature: ColumnDef_ColumnDataType<TFeatures, TData, TValue>
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnDataTypeFeature: Column_ColumnDataType
  }
  interface Cell_FeatureMap {
    columnDataTypeFeature: Cell_ColumnDataType
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyDataTypeTable = {
  options: TableOptions_ColumnDataType
  getLocale: () => string | undefined
  getDataTypeDefinition: (name: DataGridDataType) => DataTypeDefinition
  getText: () => DataGridText
}
type AnyDataTypeColumnDef = ColumnDef_ColumnDataType<
  TableFeatures,
  RowData,
  unknown
>

/** The text a column shows for a value, as `cell.getFormattedValue()` gives it. */
export function formatColumnValue(
  column: Column<TableFeatures, RowData>,
  row: Row<TableFeatures, RowData>,
  value: unknown
): string {
  const grid = column.table as unknown as AnyDataTypeTable
  const columnDef = column.columnDef as AnyDataTypeColumnDef
  const locale = grid.getLocale()
  if (columnDef.format) return columnDef.format(value, { row, locale })
  return grid
    .getDataTypeDefinition(columnDef.dataType ?? "text")
    .format(value, {
      locale,
      formatOptions: columnDef.formatOptions,
      text: grid.getText(),
    })
}

export const columnDataTypeFeature: TableFeature = {
  getDefaultColumnDef: () => ({
    cell: ({ cell }: { cell: unknown }) =>
      (cell as Cell_ColumnDataType).getFormattedValue(),
  }),
  constructTableAPIs: (table) => {
    const options = () => table.options as TableOptions_ColumnDataType
    assignTableAPIs("columnDataTypeFeature", table, {
      table_getLocale: { fn: () => options().locale },
      table_getDataTypeDefinition: {
        fn: (name: DataGridDataType) =>
          options().dataTypes?.[name] ??
          builtInDataTypes[name as keyof typeof builtInDataTypes] ??
          builtInDataTypes.text,
      },
    })
  },
  initColumnInstanceData: (column) => {
    const columnDef = column.columnDef as { enableSorting?: boolean }
    columnDef.enableSorting ??= (
      column as unknown as Column_ColumnDataType
    ).getDataTypeDefinition().enableSorting
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnDataTypeFeature", prototype, table, {
      column_getDataType: {
        fn: (column) =>
          (column.columnDef as AnyDataTypeColumnDef).dataType ?? "text",
      },
      column_getDataTypeDefinition: {
        fn: (column) =>
          (column.table as unknown as AnyDataTypeTable).getDataTypeDefinition(
            (column.columnDef as AnyDataTypeColumnDef).dataType ?? "text"
          ),
      },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnDataTypeFeature", prototype, table, {
      cell_getFormattedValue: {
        fn: (cell) => formatColumnValue(cell.column, cell.row, cell.getValue()),
      },
    })
  },
}
