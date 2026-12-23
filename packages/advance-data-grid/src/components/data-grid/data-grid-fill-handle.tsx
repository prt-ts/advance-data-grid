"use client"

import {
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
} from "react"

import {
  trackCellDrag,
  type DraggedCell,
} from "@/components/data-grid/data-grid-cell-drag"
import {
  useLayoutContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { sharedSubscribe } from "@/lib/shared-subscribe"

interface FillCell {
  row: { id: string; getDisplayIndex: () => number }
  column: { id: string }
}

const none = ""

// One primitive snapshot per cell: "h" when it carries the Fill Handle, then preview edges.
export function useFillHandleState(grid: AnyDataGrid, cell: FillCell) {
  const snapshot = () => {
    let state = none
    const handle =
      grid.options.enableFillHandle === true &&
      grid.atoms.cellSelection.get().length > 0
        ? grid.getFillHandleCell()
        : undefined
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
    sharedSubscribe(grid.atoms, "cellSelection", "fillPreview"),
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

// The square on the last Cell Range's end corner; dragging it fills the cells it passes.
export function FillHandle({ grid }: { grid: AnyDataGrid }) {
  const layout = useLayoutContext("FillHandle")
  const handleMouseDown = (event: MouseEvent<HTMLSpanElement>) => {
    if (event.button !== 0) return
    // the cell under it would start a new Cell Range
    event.preventDefault()
    event.stopPropagation()
    const root = event.currentTarget.closest<HTMLElement>(
      '[data-slot="data-grid"]'
    )
    if (!root) return
    let target: DraggedCell | undefined
    const finish = () => {
      document.removeEventListener("keydown", onKey, true)
      grid.setFillPreview(null)
    }
    const cancel = trackCellDrag(root, {
      getInsets: () => layout.insets,
      rtl: grid.getDirection() === "rtl",
      onCell: (cell) => {
        target = cell
        grid.setFillPreview(
          grid.getFillBounds(cell.rowId, cell.columnId) ?? null
        )
      },
      onEnd: () => {
        finish()
        if (target) grid.fillToCell(target.rowId, target.columnId)
      },
    })
    const onKey = (key: KeyboardEvent) => {
      if (key.key !== "Escape") return
      key.preventDefault()
      key.stopPropagation()
      cancel()
      finish()
    }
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
