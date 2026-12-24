import { useSyncExternalStore } from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"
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
