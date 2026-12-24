"use client"

import type { RowData } from "@tanstack/react-table"
import { GripVertical } from "lucide-react"

import {
  rowDragColumn,
  useRowDragHandle,
  type DataGridRowDragHandleProps,
} from "@/shared/use-row-drag-handle"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridRowDragHandleProps } from "@/shared/use-row-drag-handle"

/** Renders nothing for pinned rows, which keep their place. */
export const DataGridRowDragHandle = forwardRef(function DataGridRowDragHandle<
  TData extends RowData = RowData,
>(props: DataGridRowDragHandleProps<TData>) {
  return props.row.getIsPinned() ? null : <RowDragHandle {...props} />
})

const RowDragHandle = forwardRef(function RowDragHandle<
  TData extends RowData = RowData,
>({ row, className, style, ref, ...props }: DataGridRowDragHandleProps<TData>) {
  const handleProps = useRowDragHandle({ row, style, ref })
  return (
    <button
      {...handleProps}
      className={cn(
        "flex h-6 min-w-0 flex-1 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
      {...props}
    >
      <GripVertical aria-hidden className="size-4" />
    </button>
  )
})

/** The drag handle column; the ready-made grid adds it when `enableRowDragging` is set. */
export const createRowDragColumn = <TData extends RowData>() =>
  rowDragColumn<TData>({
    header: (label) => <span className="sr-only">{label}</span>,
    handle: (row) => <DataGridRowDragHandle row={row} />,
  })
