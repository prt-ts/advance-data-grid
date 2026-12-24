"use client"

import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

/** A row of grid controls (quick search, export, Draft actions) above the grid; put it first in `<DataGridFrame>`. */
export const DataGridToolbar = forwardRef(function DataGridToolbar({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="data-grid-toolbar"
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-border bg-muted/50 px-3 py-2",
        className
      )}
      {...props}
    />
  )
})
