"use client"

import { useDndContext } from "@dnd-kit/core"
import { useSortable } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import { GripVertical } from "lucide-react"
import { useContext, type ComponentProps } from "react"

import type { DataGridColumnDef, GridRow } from "@/headless/features"
import {
  isRowDrag,
  rowDragId,
  RowDragContext,
  type RowDragData,
} from "@/shared/data-grid-dnd"
import { rowDragColumnId } from "@/shared/control-columns"
import { cn } from "@/lib/utils"
import { useMergedRef } from "@/lib/use-merged-ref"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRowDragHandleProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"button">, "type"> {
  row: GridRow<TData>
}

/** Renders nothing for pinned rows, which keep their place. */
export const DataGridRowDragHandle = forwardRef(function DataGridRowDragHandle<
  TData extends RowData = RowData,
>(props: DataGridRowDragHandleProps<TData>) {
  return props.row.getIsPinned() ? null : <RowDragHandle {...props} />
})

const RowDragHandle = forwardRef(function RowDragHandle<
  TData extends RowData = RowData,
>({ row, className, style, ref, ...props }: DataGridRowDragHandleProps<TData>) {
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

  return (
    <button
      ref={handleRef}
      type="button"
      aria-label={row.table.getText().moveRow({ row: row.getLabel() })}
      aria-describedby={enabled ? describedBy : undefined}
      disabled={!enabled}
      data-slot="data-grid-row-drag-handle"
      data-dragging={isDragging || undefined}
      className={cn(
        "flex h-6 min-w-0 flex-1 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
      // fills the cell, padding included
      style={{
        marginInline: "calc(var(--data-grid-cell-padding-inline, 12px) * -1)",
        ...style,
      }}
      // out of the tab order: Space on the focused drag cell picks the row up
      tabIndex={-1}
      {...(enabled ? listeners : undefined)}
      {...props}
    >
      <GripVertical aria-hidden className="size-4" />
    </button>
  )
})

/** The drag handle column; the ready-made grid adds it when `enableRowDragging` is set. */
export function createRowDragColumn<
  TData extends RowData,
>(): DataGridColumnDef<TData> {
  return {
    id: rowDragColumnId,
    header: ({ table }) => (
      <span className="sr-only">{table.getText().moveRowColumn}</span>
    ),
    columnMenuTrigger: "none",
    cell: ({ row }) => <DataGridRowDragHandle row={row} />,
    size: 40,
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    enableReordering: false,
    enableResizing: false,
    enableCellFlash: false,
    enableCellSelection: false,
    skeleton: () => null,
  }
}
