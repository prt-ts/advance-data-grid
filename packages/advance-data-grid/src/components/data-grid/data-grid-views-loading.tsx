"use client"

import type { ComponentProps } from "react"

import { DataGridFrame } from "@/components/data-grid/data-grid-frame"
import { Skeleton } from "@/components/ui/skeleton"

/** Holds the Grid's place while its saved views load. */
export function DataGridViewsLoading({
  label,
  ...props
}: ComponentProps<"div"> & { label: string }) {
  return (
    <DataGridFrame
      role="status"
      aria-label={label}
      {...props}
      data-slot="data-grid-views-loading"
    >
      <div className="h-9 flex-none border-b border-border bg-muted/50" />
      {Array.from({ length: 8 }, (_, row) => (
        <div
          key={row}
          className="flex h-9 flex-none items-center border-b border-border px-3"
        >
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </DataGridFrame>
  )
}
