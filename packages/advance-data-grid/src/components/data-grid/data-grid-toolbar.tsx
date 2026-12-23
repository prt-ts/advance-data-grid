"use client"

import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** A row of grid controls (quick search, export, Draft actions) above the grid. */
export function DataGridToolbar({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="data-grid-toolbar"
      className={cn("mb-2 flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  )
}
