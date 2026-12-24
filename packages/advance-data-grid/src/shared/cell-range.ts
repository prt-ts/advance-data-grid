import type { CellSelectionEdges } from "@tanstack/react-table"
import {
  useSyncExternalStore,
  type CSSProperties,
  type SyntheticEvent,
} from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"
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

/** Lays the outline over the cell, so it never moves content or clashes with pinned dividers. */
export function cellRangeOutlineStyle(
  edges: CellRangeEdges,
  rtl: boolean
): CSSProperties {
  const width = (on: boolean) => (on ? edgeWidth : 0)
  return {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    borderStyle: "solid",
    borderTopWidth: width(edges.top),
    borderBottomWidth: width(edges.bottom),
    borderLeftWidth: width(rtl ? edges.end : edges.start),
    borderRightWidth: width(rtl ? edges.start : edges.end),
  }
}

const controls =
  'button, a, input, select, textarea, label, [contenteditable], [role="checkbox"], [role="button"], [role="switch"], [role="slider"]'

/** Whether React passed on an event from a popup of this element: a child in React, but elsewhere on the page. */
export const isFromPopup = (event: SyntheticEvent) =>
  !event.currentTarget.contains(event.target as Node)

// Controls inside a cell, and its popups, keep their own pointer behaviour.
export const isCellControl = (target: Element, cellElement: Element) => {
  if (!cellElement.contains(target)) return true
  const control = target.closest(controls)
  return !!control && control !== cellElement && cellElement.contains(control)
}
