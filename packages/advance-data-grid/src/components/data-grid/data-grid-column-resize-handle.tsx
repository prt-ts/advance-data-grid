"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridHeader } from "@/headless/features"
import { fitColumnToContent } from "@/components/data-grid/fit-column-to-content"
import { cn } from "@/lib/utils"

export interface DataGridColumnResizeHandleProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  header: GridHeader<TData>
}

export function DataGridColumnResizeHandle<TData extends RowData = RowData>({
  header,
  className,
  style,
  onDoubleClick,
  onPointerDown,
  ...props
}: DataGridColumnResizeHandleProps<TData>) {
  if (!header.column.getCanResize()) return null
  const resize = header.getResizeHandler()
  return (
    <div
      aria-hidden="true"
      data-slot="data-grid-column-resize-handle"
      data-resizing={header.column.getIsResizing() || undefined}
      className={cn(
        "transition-colors hover:bg-ring/50 data-resizing:bg-ring",
        className
      )}
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        insetInlineEnd: 0,
        width: 6,
        cursor: "col-resize",
        touchAction: "none",
        userSelect: "none",
        ...style,
      }}
      onPointerDown={(event) => {
        // keeps a resize from starting a column drag
        event.stopPropagation()
        onPointerDown?.(event)
      }}
      onMouseDown={resize}
      onTouchStart={resize}
      onDoubleClick={(event) => {
        onDoubleClick?.(event)
        const grid = event.currentTarget.closest('[role="grid"]')
        if (grid && !event.defaultPrevented) {
          fitColumnToContent(grid, header.column)
        }
      }}
      {...props}
    />
  )
}
