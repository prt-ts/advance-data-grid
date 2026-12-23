import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

/** A row move made by the user; indexes are positions in the host's data (`row.index`). */
export interface DataGridRowMove {
  rowId: string
  /** The row whose place the moved row takes. */
  targetRowId: string
  fromIndex: number
  toIndex: number
}

export interface TableOptions_RowDragging<TData extends RowData = RowData> {
  /** Shows a drag handle column and lets users reorder rows. Off while sorting, grouping or Tree Data is on. */
  enableRowDragging?: boolean
  /** Called when the user moves a row; update `data` (e.g. with `applyRowMove`) to keep the new order. */
  onRowMove?: (move: DataGridRowMove) => void
  /** Text that names a row in drag handles and announcements (default: its first data cell). */
  getRowLabel?: (row: TData) => string
}

export interface Table_RowDragging {
  /** Whether rows can be dragged now. */
  getCanDragRows: () => boolean
  /** Moves a row into `targetRowId`'s place and reports it through `onRowMove`. */
  moveRow: (rowId: string, targetRowId: string) => void
}

export interface Row_RowDragging {
  getLabel: () => string
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    rowDraggingFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowDraggingFeature: TableOptions_RowDragging<TData>
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowDraggingFeature: Table_RowDragging
  }
  interface Row_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowDraggingFeature: Row_RowDragging
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

/** Returns a copy of `data` with the moved row in its new place. */
export function applyRowMove<T>(
  data: readonly T[],
  move: DataGridRowMove
): T[] {
  const next = [...data]
  const [item] = next.splice(move.fromIndex, 1)
  if (item === undefined) return next
  next.splice(move.toIndex, 0, item)
  return next
}

interface DraggableRow {
  index: number
  original: RowData
  getAllCellsByColumnId: () => Record<
    string,
    { getFormattedValue?: () => string } | undefined
  >
}
interface DraggableTable {
  options: TableOptions_RowDragging<RowData>
  atoms: Record<string, { get: () => unknown } | undefined>
  getIsTreeData?: () => boolean
  getRow: (id: string, searchAll?: boolean) => DraggableRow | undefined
  getVisibleLeafColumns: () => { id: string; accessorFn?: unknown }[]
}

const isActive = (value: unknown) => Array.isArray(value) && value.length > 0

export const rowDraggingFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as DraggableTable
    const getCanDragRows = () =>
      grid.options.enableRowDragging === true &&
      !isActive(grid.atoms.sorting?.get()) &&
      !isActive(grid.atoms.grouping?.get()) &&
      !grid.getIsTreeData?.()
    assignTableAPIs("rowDraggingFeature", table, {
      table_getCanDragRows: { fn: getCanDragRows },
      table_moveRow: {
        fn: (rowId: string, targetRowId: string) => {
          if (!getCanDragRows() || rowId === targetRowId) return
          const from = grid.getRow(rowId, true)
          const to = grid.getRow(targetRowId, true)
          if (!from || !to) return
          grid.options.onRowMove?.({
            rowId,
            targetRowId,
            fromIndex: from.index,
            toIndex: to.index,
          })
        },
      },
    })
  },
  assignRowPrototype: (prototype, table) => {
    assignPrototypeAPIs("rowDraggingFeature", prototype, table, {
      row_getLabel: {
        fn: (row) => {
          const draggable = row as unknown as DraggableRow
          const grid = row.table as unknown as DraggableTable
          const custom = grid.options.getRowLabel
          if (custom) return custom(draggable.original)
          const column = grid
            .getVisibleLeafColumns()
            .find((column) => column.accessorFn)
          if (!column) return row.id
          return (
            draggable
              .getAllCellsByColumnId()
              [column.id]?.getFormattedValue?.() ?? row.id
          )
        },
      },
    })
  },
}
