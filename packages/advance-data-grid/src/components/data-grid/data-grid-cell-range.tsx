"use client"

import { useSyncExternalStore, type RefObject } from "react"

import type { CellSelectionEdges } from "@tanstack/react-table"

import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"

const noRange = ""

// Primitive snapshot, so only cells whose selection or outline changed re-render.
export function useCellRangeState(
  grid: AnyDataGrid,
  cell: {
    getIsSelected: () => boolean
    getSelectionEdges: () => CellSelectionEdges
  }
) {
  const selection = grid.atoms.cellSelection
  const snapshot = () => {
    if (!grid.getHasCellRange() || !cell.getIsSelected()) return noRange
    const { top, right, bottom, left } = cell.getSelectionEdges()
    return `${+top}${+right}${+bottom}${+left}`
  }
  const state = useSyncExternalStore(
    (listener) => {
      const subscription = selection.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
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

// Scrolls the Grid while a range drag is held past its edge, extending the range to the edge cell.
export function startCellRangeAutoScroll(
  grid: AnyDataGrid,
  scrollRef: RefObject<HTMLElement | null>,
  getInsets: () => { top: number; bottom: number; start: number; end: number },
  onEnd: () => void
) {
  let pointer: { x: number; y: number } | undefined
  let frame = 0

  const extendTo = (x: number, y: number) => {
    const root = scrollRef.current
    const target = document.elementFromPoint(x, y)?.closest('[role="gridcell"]')
    if (!root || !target) return
    if (target.closest('[data-slot="data-grid"]') !== root) return
    const rowId = target.getAttribute("data-row-id")
    const columnId = target.getAttribute("data-column-id")
    if (rowId === null || columnId === null) return
    const cell = grid.getRow(rowId, true)?.getAllCellsByColumnId()[columnId]
    cell?.getSelectionExtendHandler()(undefined)
  }

  const tick = () => {
    frame = 0
    const root = scrollRef.current
    if (!root || !pointer || !grid.getIsSelectingCellRange()) return
    const rect = root.getBoundingClientRect()
    const insets = getInsets()
    const rtl = grid.getDirection() === "rtl"
    const left = rect.left + root.clientLeft + (rtl ? insets.end : insets.start)
    const right =
      rect.left +
      root.clientLeft +
      root.clientWidth -
      (rtl ? insets.start : insets.end)
    const top = rect.top + root.clientTop + insets.top
    const bottom = rect.top + root.clientTop + root.clientHeight - insets.bottom
    const speed = (distance: number) =>
      Math.min(40, Math.ceil(distance / 2) + 4)
    const dx =
      pointer.x < left
        ? -speed(left - pointer.x)
        : pointer.x > right
          ? speed(pointer.x - right)
          : 0
    const dy =
      pointer.y < top
        ? -speed(top - pointer.y)
        : pointer.y > bottom
          ? speed(pointer.y - bottom)
          : 0
    if (!dx && !dy) return
    root.scrollBy({ left: dx, top: dy })
    const x = Math.min(Math.max(pointer.x, left + 1), right - 1)
    const y = Math.min(Math.max(pointer.y, top + 1), bottom - 1)
    // after the scroll's re-render, so the cell at the edge is the new one
    requestAnimationFrame(() => extendTo(x, y))
    frame = requestAnimationFrame(tick)
  }

  const onMove = (event: MouseEvent) => {
    pointer = { x: event.clientX, y: event.clientY }
    if (!frame) frame = requestAnimationFrame(tick)
  }
  const onUp = () => {
    cancelAnimationFrame(frame)
    document.removeEventListener("mousemove", onMove)
    document.removeEventListener("mouseup", onUp)
    onEnd()
  }
  document.addEventListener("mousemove", onMove)
  document.addEventListener("mouseup", onUp)
}
