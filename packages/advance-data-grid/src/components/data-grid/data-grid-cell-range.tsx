"use client"

import { cellRangeOutlineStyle, type CellRangeEdges } from "@/shared/cell-range"

export function CellRangeOutline({
  edges,
  rtl,
}: {
  edges: CellRangeEdges
  rtl: boolean
}) {
  return (
    <span
      aria-hidden
      data-slot="data-grid-range-outline"
      className="border-primary bg-primary/10"
      style={cellRangeOutlineStyle(edges, rtl)}
    />
  )
}
