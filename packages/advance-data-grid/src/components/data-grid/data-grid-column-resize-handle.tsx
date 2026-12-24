"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridHeader } from "@/headless/features"
import { fitColumnToContent } from "@/headless/fit-column-to-content"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridColumnResizeHandleProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  header: GridHeader<TData>
}

export const DataGridColumnResizeHandle = forwardRef(
  function DataGridColumnResizeHandle<TData extends RowData = RowData>({
    header,
    className,
    style,
    onDoubleClick,
    onPointerDown,
    ...props
  }: DataGridColumnResizeHandleProps<TData>) {
    if (!header.column.getCanResize()) return null
    const startResize = header.getResizeHandler()
    const resize = (event: unknown) => {
      const { id, table } = header.column
      table.holdColumnsBefore(id)
      startResize(event)
    }
    return (
      <div
        aria-hidden="true"
        data-slot="data-grid-column-resize-handle"
        data-resizing={header.column.getIsResizing() || undefined}
        className={cn("group/resize flex items-center justify-end", className)}
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          insetInlineEnd: 0,
          width: 8,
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
          const grid = event.currentTarget.closest('[data-slot="data-grid"]')
          if (grid && !event.defaultPrevented) {
            fitColumnToContent(grid, header.column)
          }
        }}
        {...props}
      >
        {/* shows while the header cell is hovered; always on touch screens */}
        <span className="h-1/2 w-0.5 rounded-full bg-border opacity-0 transition-opacity group-hover/header:opacity-100 group-hover/resize:bg-ring group-data-resizing/resize:h-full group-data-resizing/resize:bg-primary group-data-resizing/resize:opacity-100 pointer-coarse:opacity-100" />
      </div>
    )
  }
)
