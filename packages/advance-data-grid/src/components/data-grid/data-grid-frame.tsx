"use client"

import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

/** Makes a `<DataGridRoot>` fill a `<DataGridFrame>`, which draws the border instead. */
export const framedGridClass =
  "min-h-0 min-w-0 flex-1 rounded-none border-0 focus-visible:ring-inset"

/** One bordered box around the grid and its toolbar, side panel, status bar and page controls. */
export const DataGridFrame = forwardRef(function DataGridFrame({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="data-grid-frame"
      className={cn(
        "relative flex flex-col overflow-hidden rounded-lg border border-border bg-background text-foreground",
        className
      )}
      {...props}
    />
  )
})
