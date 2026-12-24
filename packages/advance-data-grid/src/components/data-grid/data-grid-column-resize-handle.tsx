"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { GridHeader } from "@/headless/features"
import { getResizeHandleProps } from "@/shared/column-resize"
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
    const handleProps = getResizeHandleProps({
      header,
      style,
      onDoubleClick,
      onPointerDown,
    })
    if (!handleProps) return null
    return (
      <div
        {...handleProps}
        className={cn("group/resize flex items-center justify-end", className)}
        {...props}
      >
        {/* shows while the header cell is hovered; always on touch screens */}
        <span className="h-1/2 w-0.5 rounded-full bg-border opacity-0 transition-opacity group-hover/header:opacity-100 group-hover/resize:bg-ring group-data-resizing/resize:h-full group-data-resizing/resize:bg-primary group-data-resizing/resize:opacity-100 pointer-coarse:opacity-100" />
      </div>
    )
  }
)
