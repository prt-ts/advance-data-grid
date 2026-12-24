"use client"

import type { CSSProperties, MouseEvent } from "react"

import { trackCellDrag, type DraggedCell } from "@/shared/data-grid-cell-drag"
import { useLayoutContext, type AnyDataGrid } from "@/shared/data-grid-context"
import type { useFillHandleState } from "@/shared/fill-handle-state"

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
