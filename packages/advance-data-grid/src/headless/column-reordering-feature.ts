import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import type { ColumnDef_FixedColumn } from "@/headless/fixed-column-feature"

export interface ColumnDef_ColumnReordering {
  /** `false` keeps the column at its position: it can't be dragged or moved past. */
  enableReordering?: boolean
}

export interface TableOptions_ColumnReordering {
  /** `false` turns column reordering off for the whole grid. */
  enableColumnReordering?: boolean
}

export interface Table_ColumnReordering {
  /** Moves a column or Column Group to `toIndex` in `getAllLeafColumns()` order; locked columns keep their positions and groups stay together. */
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
  parent?: ReorderableColumn
  columns: ReorderableColumn[]
  getCanReorder: () => boolean
  getLeafColumns: () => ReorderableColumn[]
}
interface ReorderableTable {
  options: TableOptions_ColumnReordering
  getAllColumns: () => ReorderableColumn[]
  getAllLeafColumns: () => ReorderableColumn[]
  getColumn: (columnId: string) => ReorderableColumn | undefined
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

/** The target column, or its ancestor, that sits beside `source` in the same Column Group. */
export function getColumnDropUnit<TColumn extends { parent?: TColumn }>(
  source: TColumn,
  target: TColumn
): TColumn | undefined {
  let unit: TColumn | undefined = target
  while (unit && unit.parent !== source.parent) unit = unit.parent
  return unit
}

/** Moves `sourceId` (a leaf or a Column Group) to the target leaf's place in `order`, keeping groups together. */
export function reorderColumnIds(
  table: unknown,
  order: string[],
  sourceId: string,
  targetId: string
): string[] | undefined {
  const grid = table as ReorderableTable
  const source = grid.getColumn(sourceId)
  const target = grid.getColumn(targetId)
  const unit = source && target && getColumnDropUnit(source, target)
  if (!source || !unit) return undefined
  const position = new Map(order.map((id, index) => [id, index]))
  const at = (id: string) => position.get(id) ?? -1
  const units = (source.parent?.columns ?? grid.getAllColumns())
    .map((column) => ({
      column,
      leaves: column
        .getLeafColumns()
        .map((leaf) => leaf.id)
        .filter((id) => position.has(id))
        .sort((a, b) => at(a) - at(b)),
    }))
    .filter(({ leaves }) => leaves.length > 0)
    .sort((a, b) => at(a.leaves[0]!) - at(b.leaves[0]!))
  const moved = moveColumnId(
    units.map(({ column }) => column),
    source.id,
    units.findIndex(({ column }) => column === unit)
  )
  if (!moved) return undefined
  const leavesById = new Map(
    units.map(({ column, leaves }) => [column.id, leaves])
  )
  const slots = units
    .flatMap(({ leaves }) => leaves.map(at))
    .sort((a, b) => a - b)
  const leaves = moved.flatMap((id) => leavesById.get(id) ?? [])
  const next = [...order]
  slots.forEach((slot, index) => {
    next[slot] = leaves[index] as string
  })
  return next
}

export const columnReorderingFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as ReorderableTable
    assignTableAPIs("columnReorderingFeature", table, {
      table_moveColumn: {
        fn: (columnId: string, toIndex: number) => {
          const ids = grid.getAllLeafColumns().map((column) => column.id)
          const target = ids[Math.max(0, Math.min(toIndex, ids.length - 1))]
          const order = target && reorderColumnIds(grid, ids, columnId, target)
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
            false &&
          !(column.columnDef as ColumnDef_FixedColumn).fixed,
      },
    })
  },
}
