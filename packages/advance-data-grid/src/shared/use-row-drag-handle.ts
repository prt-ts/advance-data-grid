"use client"

import { useDndContext } from "@dnd-kit/core"
import { useSortable } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import { useContext, type ComponentProps, type ReactNode } from "react"

import type { DataGridColumnDef, GridRow } from "@/headless/features"
import { useMergedRef } from "@/lib/use-merged-ref"
import { rowDragColumnId } from "@/shared/control-columns"
import {
  isRowDrag,
  rowDragId,
  RowDragContext,
  type RowDragData,
} from "@/shared/data-grid-dnd"

export interface DataGridRowDragHandleProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"button">, "type"> {
  row: GridRow<TData>
}

/** The button that picks a row up. */
export function useRowDragHandle<TData extends RowData>({
  row,
  style,
  ref,
}: Pick<DataGridRowDragHandleProps<TData>, "row" | "style" | "ref">) {
  const { enabled, describedBy } = useContext(RowDragContext)
  const dragged = useDndContext().active?.data.current
  const otherDrag = dragged !== undefined && !isRowDrag(dragged)
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } =
    useSortable({
      id: rowDragId(row.id),
      data: { type: "row", rowId: row.id } satisfies RowDragData,
      disabled: { draggable: !enabled, droppable: !enabled || otherDrag },
    })
  const handleRef = useMergedRef(ref, setNodeRef, setActivatorNodeRef)
  return {
    ref: handleRef,
    type: "button",
    "aria-label": row.table.getText().moveRow({ row: row.getLabel() }),
    "aria-describedby": enabled ? describedBy : undefined,
    disabled: !enabled,
    "data-slot": "data-grid-row-drag-handle",
    "data-dragging": isDragging || undefined,
    // fills the cell, padding included
    style: {
      marginInline: "calc(var(--data-grid-cell-padding-inline, 12px) * -1)",
      ...style,
    },
    // out of the tab order: Space on the focused drag cell picks the row up
    tabIndex: -1,
    ...(enabled ? listeners : undefined),
  } as const
}

/** The drag handle column, drawn with a UI's own parts. */
export function rowDragColumn<TData extends RowData>(parts: {
  /** Names the column for screen readers only. */
  header: (label: string) => ReactNode
  handle: (row: GridRow<TData>) => ReactNode
}): DataGridColumnDef<TData> {
  return {
    id: rowDragColumnId,
    header: ({ table }) => parts.header(table.getText().moveRowColumn),
    columnMenuTrigger: "none",
    cell: ({ row }) => parts.handle(row),
    size: 40,
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    enableReordering: false,
    fixed: "auto",
    enableResizing: false,
    enableCellFlash: false,
    enableCellSelection: false,
    skeleton: () => null,
  }
}
