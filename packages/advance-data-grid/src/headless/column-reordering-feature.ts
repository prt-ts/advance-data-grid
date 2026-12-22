import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

export interface ColumnDef_ColumnReordering {
  /** `false` keeps the column at its position: it can't be dragged or moved past. */
  enableReordering?: boolean
}

export interface TableOptions_ColumnReordering {
  /** `false` turns column reordering off for the whole grid. */
  enableColumnReordering?: boolean
}

export interface Table_ColumnReordering {
  /** Moves a column to `toIndex` in `getAllLeafColumns()` order; locked columns keep their positions. */
  moveColumn: (columnId: string, toIndex: number) => void
}

export interface Column_ColumnReordering {
  getCanReorder: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnReorderingFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnReorderingFeature: TableOptions_ColumnReordering
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnReorderingFeature: Table_ColumnReordering
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    columnReorderingFeature: ColumnDef_ColumnReordering
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnReorderingFeature: Column_ColumnReordering
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface ReorderableColumn {
  id: string
  getCanReorder: () => boolean
}
interface ReorderableTable {
  options: TableOptions_ColumnReordering
  getAllLeafColumns: () => ReorderableColumn[]
  setColumnOrder: (order: string[]) => void
}

function moveColumnId(
  columns: ReorderableColumn[],
  columnId: string,
  toIndex: number
): string[] | undefined {
  const ids = columns.map((column) => column.id)
  const from = ids.indexOf(columnId)
  const target = Math.max(0, Math.min(toIndex, ids.length - 1))
  if (from < 0 || target === from || !columns[from]?.getCanReorder()) {
    return undefined
  }
  const movable = columns.filter((column) => column.getCanReorder())
  const movableIds = movable.map((column) => column.id)
  const slice =
    target < from ? columns.slice(0, target) : columns.slice(0, target + 1)
  const before = slice.filter((column) => column.getCanReorder()).length
  const to = Math.max(0, target < from ? before : before - 1)
  movableIds.splice(movableIds.indexOf(columnId), 1)
  movableIds.splice(to, 0, columnId)
  let next = 0
  return columns.map((column) =>
    column.getCanReorder() ? (movableIds[next++] as string) : column.id
  )
}

export const columnReorderingFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as ReorderableTable
    assignTableAPIs("columnReorderingFeature", table, {
      table_moveColumn: {
        fn: (columnId: string, toIndex: number) => {
          const order = moveColumnId(
            grid.getAllLeafColumns(),
            columnId,
            toIndex
          )
          if (order) grid.setColumnOrder(order)
        },
      },
    })
  },
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnReorderingFeature", prototype, table, {
      column_getCanReorder: {
        fn: (column) =>
          (column.table as unknown as ReorderableTable).options
            .enableColumnReordering !== false &&
          (column.columnDef as ColumnDef_ColumnReordering).enableReordering !==
            false,
      },
    })
  },
}
