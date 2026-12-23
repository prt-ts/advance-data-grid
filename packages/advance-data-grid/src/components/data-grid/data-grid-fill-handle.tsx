"use client"

import {
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
} from "react"

import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"

interface FillCell {
  row: { id: string; getDisplayIndex: () => number }
  column: { id: string }
}

const none = ""

// One primitive snapshot per cell: "h" when it carries the Fill Handle, then preview edges.
export function useFillHandleState(grid: AnyDataGrid, cell: FillCell) {
  const snapshot = () => {
    let state = none
    const handle = grid.getFillHandleCell()
    if (handle?.rowId === cell.row.id && handle.columnId === cell.column.id) {
      state = "h"
    }
    const preview = grid.atoms.fillPreview.get()
    if (!preview) return state
    const row = cell.row.getDisplayIndex()
    const column = grid.getCellSelectionColumnIndexes()[cell.column.id]
    if (
      column === undefined ||
      row < preview.minRowIndex ||
      row > preview.maxRowIndex ||
      column < preview.minColumnIndex ||
      column > preview.maxColumnIndex
    ) {
      return state
    }
    return `${state}p${+(row === preview.minRowIndex)}${+(column === preview.maxColumnIndex)}${+(row === preview.maxRowIndex)}${+(column === preview.minColumnIndex)}`
  }
  const state = useSyncExternalStore(
    (listener) => {
      const subscriptions = [
        grid.atoms.cellSelection.subscribe(() => listener()),
        grid.atoms.fillPreview.subscribe(() => listener()),
      ]
      return () => subscriptions.forEach((s) => s.unsubscribe())
    },
    snapshot,
    snapshot
  )
  const at = state.indexOf("p")
  return {
    handle: state.startsWith("h"),
    preview:
      at < 0
        ? undefined
        : {
            top: state[at + 1] === "1",
            end: state[at + 2] === "1",
            bottom: state[at + 3] === "1",
            start: state[at + 4] === "1",
          },
  }
}

// Dashed outline around the cells a Fill Handle drag will cover.
export function FillPreviewOutline({
  edges,
}: {
  edges: NonNullable<ReturnType<typeof useFillHandleState>["preview"]>
}) {
  const width = (on: boolean) => (on ? 2 : 0)
  return (
    <span
      aria-hidden
      data-slot="data-grid-fill-preview"
      className="border-primary"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        borderStyle: "dashed",
        borderTopWidth: width(edges.top),
        borderBottomWidth: width(edges.bottom),
        borderInlineStartWidth: width(edges.start),
        borderInlineEndWidth: width(edges.end),
      }}
    />
  )
}

const handleStyle: CSSProperties = {
  position: "absolute",
  insetInlineEnd: 0,
  bottom: 0,
  width: 7,
  height: 7,
  cursor: "crosshair",
  zIndex: 2,
}

function cellAt(root: Element, x: number, y: number) {
  const target = document.elementFromPoint(x, y)?.closest('[role="gridcell"]')
  if (!target || target.closest('[data-slot="data-grid"]') !== root) return
  const rowId = target.getAttribute("data-row-id")
  const columnId = target.getAttribute("data-column-id")
  return rowId === null || columnId === null ? undefined : { rowId, columnId }
}

// The square on the last Cell Range's end corner; dragging it fills the cells it passes.
export function FillHandle({ grid }: { grid: AnyDataGrid }) {
  const handleMouseDown = (event: MouseEvent<HTMLSpanElement>) => {
    if (event.button !== 0) return
    // the cell under it would start a new Cell Range
    event.preventDefault()
    event.stopPropagation()
    const root = event.currentTarget.closest('[data-slot="data-grid"]')
    if (!root) return
    let target: { rowId: string; columnId: string } | undefined
    let pointer: { x: number; y: number } | undefined
    let frame = 0
    const aim = (x: number, y: number) => {
      const cell = cellAt(root, x, y)
      if (!cell) return
      target = cell
      grid.setFillPreview(grid.getFillBounds(cell.rowId, cell.columnId) ?? null)
    }
    // past the edge the Grid scrolls and the fill follows the edge cell
    const tick = () => {
      frame = 0
      if (!pointer) return
      const rect = root.getBoundingClientRect()
      const header = root.querySelector('[data-slot="data-grid-header"]')
      const top = rect.top + (header?.getBoundingClientRect().height ?? 0)
      const bottom = rect.top + root.clientHeight
      const left = rect.left
      const right = rect.left + root.clientWidth
      const speed = (distance: number) =>
        Math.min(40, Math.ceil(distance / 2) + 4)
      const { x, y } = pointer
      const dx = x < left ? -speed(left - x) : x > right ? speed(x - right) : 0
      const dy = y < top ? -speed(top - y) : y > bottom ? speed(y - bottom) : 0
      if (!dx && !dy) return
      root.scrollBy({ left: dx, top: dy })
      const edgeX = Math.min(Math.max(x, left + 1), right - 1)
      const edgeY = Math.min(Math.max(y, top + 1), bottom - 1)
      requestAnimationFrame(() => aim(edgeX, edgeY))
      frame = requestAnimationFrame(tick)
    }
    const onMove = (move: globalThis.MouseEvent) => {
      pointer = { x: move.clientX, y: move.clientY }
      aim(move.clientX, move.clientY)
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      document.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseup", onUp)
      document.removeEventListener("keydown", onKey, true)
      cancelAnimationFrame(frame)
      pointer = undefined
      grid.setFillPreview(null)
    }
    const onUp = () => {
      stop()
      if (target) grid.fillToCell(target.rowId, target.columnId)
    }
    const onKey = (key: KeyboardEvent) => {
      if (key.key !== "Escape") return
      key.preventDefault()
      key.stopPropagation()
      stop()
    }
    document.addEventListener("mousemove", onMove)
    document.addEventListener("mouseup", onUp)
    document.addEventListener("keydown", onKey, true)
  }

  return (
    <span
      aria-hidden
      data-slot="data-grid-fill-handle"
      className="border border-background bg-primary"
      style={handleStyle}
      onMouseDown={handleMouseDown}
    />
  )
}
