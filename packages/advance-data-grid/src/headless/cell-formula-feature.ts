import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type Cell,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { formatColumnValue } from "@/headless/column-data-type-feature"
import type { GridCell } from "@/headless/features"
import type { DataGridText } from "@/headless/grid-text"

/** A formula's error, such as `#DIV/0!`. */
export interface DataGridFormulaError {
  readonly code: string
}

export type DataGridFormulaResult =
  number | string | boolean | null | DataGridFormulaError

/** Evaluates the Grid's formulas; `createGridFormulas()` from the `formulas` entry makes one. */
export interface DataGridFormulas {
  evaluate: (cell: GridCell<RowData>) => DataGridFormulaResult
  /** The stored formula as the user edits it, with A1 references to the rows and columns on screen. */
  toEditText: (cell: GridCell<RowData>, formula: string) => string
  /** The typed formula as stored: A1 references become references by column id and row id. */
  toStored: (cell: GridCell<RowData>, formula: string) => string
}

export interface ColumnDef_CellFormula {
  /** Text starting with "=" is a formula: the cell stores it and shows its result. Needs the `formulas` option. */
  enableFormulas?: boolean
}

export interface TableOptions_CellFormula {
  /** The formula engine, from `createGridFormulas` in the `/formulas` entry. */
  formulas?: DataGridFormulas
}

export interface Table_CellFormula {
  /** The text-table message for a formula error code. */
  getFormulaErrorMessage: (code: string) => string
}

export interface Column_CellFormula {
  getCanUseFormulas: () => boolean
}

export interface Cell_CellFormula {
  getIsFormula: () => boolean
  /** The formula's result; `undefined` when the cell holds no formula. */
  getFormulaResult: () => DataGridFormulaResult | undefined
  getFormulaError: () => { code: string; message: string } | undefined
  /** The formula as the Cell Editor shows it. */
  getFormulaEditText: () => string | undefined
  /** The value to store for an edited value: typed formulas get references by row id. */
  toStoredValue: (value: unknown) => unknown
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    cellFormulaFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellFormulaFeature: TableOptions_CellFormula
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellFormulaFeature: Table_CellFormula
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    cellFormulaFeature: ColumnDef_CellFormula
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellFormulaFeature: Column_CellFormula
  }
  interface Cell_FeatureMap {
    cellFormulaFeature: Cell_CellFormula
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface FormulaTable extends Table_CellFormula {
  options: TableOptions_CellFormula
  getText: () => DataGridText
}

type AnyCell = Cell<TableFeatures, RowData, CellData> &
  Cell_CellFormula & { column: Column_CellFormula }

const errorText: Record<string, keyof DataGridText> = {
  "#DIV/0!": "formulaErrorDivideByZero",
  "#VALUE!": "formulaErrorValue",
  "#REF!": "formulaErrorReference",
  "#NAME?": "formulaErrorName",
  "#NUM!": "formulaErrorNumber",
  "#N/A": "formulaErrorNotAvailable",
  "#CYCLE!": "formulaErrorCycle",
}

export function isFormulaError(value: unknown): value is DataGridFormulaError {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { code?: unknown }).code === "string"
  )
}

const formulas = (cell: AnyCell) =>
  (cell.table as unknown as FormulaTable).options.formulas

const asGridCell = (cell: AnyCell) => cell as unknown as GridCell<RowData>

export const cellFormulaFeature: TableFeature = {
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as FormulaTable
    assignTableAPIs("cellFormulaFeature", anyTable, {
      table_getFormulaErrorMessage: {
        fn: (code: string) => {
          const text = table.getText()
          return text[errorText[code] ?? "formulaErrorSyntax"] as string
        },
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellFormulaFeature", prototype, table, {
      column_getCanUseFormulas: {
        fn: (column) =>
          !!(column.columnDef as ColumnDef_CellFormula).enableFormulas &&
          !!(column.table.options as TableOptions_CellFormula).formulas,
      },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellFormulaFeature", prototype, table, {
      cell_getIsFormula: {
        fn: (anyCell) => {
          const cell = anyCell as unknown as AnyCell
          const value = cell.getValue()
          return (
            typeof value === "string" &&
            value.startsWith("=") &&
            cell.column.getCanUseFormulas()
          )
        },
      },
      cell_getFormulaResult: {
        fn: (anyCell) => {
          const cell = anyCell as unknown as AnyCell
          if (!cell.getIsFormula()) return undefined
          return formulas(cell)?.evaluate(asGridCell(cell))
        },
      },
      cell_getFormulaError: {
        fn: (anyCell) => {
          const cell = anyCell as unknown as AnyCell
          const result = cell.getFormulaResult()
          if (!isFormulaError(result)) return undefined
          const grid = cell.table as unknown as FormulaTable
          return {
            code: result.code,
            message: grid.getFormulaErrorMessage(result.code),
          }
        },
      },
      cell_getFormulaEditText: {
        fn: (anyCell) => {
          const cell = anyCell as unknown as AnyCell
          if (!cell.getIsFormula()) return undefined
          return formulas(cell)?.toEditText(
            asGridCell(cell),
            cell.getValue() as string
          )
        },
      },
      cell_toStoredValue: {
        fn: (anyCell, value: unknown) => {
          const cell = anyCell as unknown as AnyCell
          const engine = formulas(cell)
          if (
            !engine ||
            typeof value !== "string" ||
            !value.startsWith("=") ||
            !cell.column.getCanUseFormulas()
          ) {
            return value
          }
          return engine.toStored(asGridCell(cell), value)
        },
      },
      // replaces columnDataTypeFeature's: formula cells show their result
      cell_getFormattedValue: {
        fn: (anyCell) => {
          const cell = anyCell as unknown as AnyCell
          const result = cell.getFormulaResult()
          if (result === undefined)
            return formatColumnValue(cell.column, cell.row, cell.getValue())
          if (isFormulaError(result)) return result.code
          return formatColumnValue(cell.column, cell.row, result)
        },
      },
    })
  },
}
