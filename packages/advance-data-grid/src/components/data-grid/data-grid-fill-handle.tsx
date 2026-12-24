"use client"

import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  fillPreviewStyle,
  useFillHandle,
  type useFillHandleState,
} from "@/shared/fill-handle-state"

// Dashed outline around the cells a Fill Handle drag will cover.
export function FillPreviewOutline({
  edges,
}: {
  edges: NonNullable<ReturnType<typeof useFillHandleState>["preview"]>
}) {
  return (
    <span
      aria-hidden
      data-slot="data-grid-fill-preview"
      className="border-primary"
      style={fillPreviewStyle(edges)}
    />
  )
}

export function FillHandle({ grid }: { grid: AnyDataGrid }) {
  return (
    <span
      {...useFillHandle(grid)}
      className="border border-background bg-primary"
    />
  )
}
