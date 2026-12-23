"use client"

import { useSyncExternalStore } from "react"

import type { CellSelectionEdges } from "@tanstack/react-table"

import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"
import { sharedSubscribe } from "@/lib/shared-subscribe"

const noRange = ""

// Primitive snapshot, so only cells whose selection or outline changed re-render.
export function useCellRangeState(
  grid: AnyDataGrid,
  cell: {
    getIsSelected: () => boolean
    getSelectionEdges: () => CellSelectionEdges
  }
) {
  const snapshot = () => {
    if (!grid.getHasCellRange() || !cell.getIsSelected()) return noRange
    const { top, right, bottom, left } = cell.getSelectionEdges()
    return `${+top}${+right}${+bottom}${+left}`
  }
  const state = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "cellSelection"),
    snapshot,
    snapshot
  )
  if (state === noRange) return undefined
  return {
    top: state[0] === "1",
    end: state[1] === "1",
    bottom: state[2] === "1",
    start: state[3] === "1",
  }
}

export type CellRangeEdges = NonNullable<ReturnType<typeof useCellRangeState>>

const edgeWidth = 2

// Fill and outline drawn over the cell, so they never move content or clash with pinned dividers.
export function CellRangeOutline({
  edges,
  rtl,
}: {
  edges: CellRangeEdges
  rtl: boolean
}) {
  const width = (on: boolean) => (on ? edgeWidth : 0)
  return (
    <span
      aria-hidden
      data-slot="data-grid-range-outline"
      className="border-primary bg-primary/10"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        borderStyle: "solid",
        borderTopWidth: width(edges.top),
        borderBottomWidth: width(edges.bottom),
        borderLeftWidth: width(rtl ? edges.end : edges.start),
        borderRightWidth: width(rtl ? edges.start : edges.end),
      }}
    />
  )
}

const controls =
  'button, a, input, select, textarea, label, [contenteditable], [role="checkbox"], [role="button"], [role="switch"], [role="slider"]'

// Controls inside a cell keep their own pointer behaviour.
export const isCellControl = (target: Element, cellElement: Element) => {
  const control = target.closest(controls)
  return !!control && control !== cellElement && cellElement.contains(control)
}
