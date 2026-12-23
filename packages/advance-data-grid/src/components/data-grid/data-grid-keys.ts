import type { RowData } from "@tanstack/react-table"

import type { DataGridFeatures } from "@/headless/features"
import type { EditHistoryAction } from "@/headless/edit-history-feature"
import type { FillDirection } from "@/headless/fill-handle-feature"
import type {
  FocusMove,
  FocusPosition,
} from "@/headless/keyboard-navigation-feature"
import { getToggleCellEditor } from "@/components/data-grid/data-grid-cell-editors"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"
import { rowDragColumnId } from "@/components/data-grid/data-grid-row-drag"
import { rowSelectionColumnId } from "@/components/data-grid/data-grid-row-selection"

export type GridFocusPosition = FocusPosition<DataGridFeatures, RowData>

export interface GridKey {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
  isComposing?: boolean
}

export interface GridKeyContext {
  /** The Focused Cell. */
  position: GridFocusPosition | undefined
  /** Whether the key was pressed on the Focused Cell itself, not on a control in it. */
  onCell: boolean
  canOpenCellMenu: boolean
}

/** What a key does on the Grid's cells. */
export type GridKeyAction =
  | { kind: "pickUpRow" }
  | { kind: "toggleRowSelected" }
  | { kind: "toggleExpanded" }
  | { kind: "toggleValue" }
  | { kind: "openCellMenu" }
  | { kind: "cancelCut" }
  | { kind: "fill"; direction: FillDirection }
  | { kind: "history"; action: EditHistoryAction }
  | { kind: "extendRange"; move: FocusMove }
  | { kind: "selectColumns" }
  | { kind: "edit"; startKey: string }
  | { kind: "move"; move: FocusMove }

const isCellMenuKey = (event: GridKey) =>
  event.key === "ContextMenu" ||
  (event.key === "F10" && event.shiftKey && !event.ctrlKey && !event.altKey)

const isExpanderCell = (cell: GridFocusPosition["cell"]) =>
  cell.getIsTreeCell() || cell.getIsDetailToggleCell()

export const isSelectColumnKey = (event: GridKey) =>
  event.key === " " &&
  event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey &&
  !event.altKey

// Enter and F2 edit the value; a printable character replaces it. `undefined`: the key doesn't start an edit.
function editStartKey(event: GridKey) {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined
  if (event.isComposing) return undefined
  if (event.key === "Enter" || event.key === "F2") {
    return event.shiftKey ? undefined : ""
  }
  if (event.key.length !== 1) return undefined
  // Shift+Space belongs to Cell Ranges.
  if (event.key === " " && event.shiftKey) return undefined
  return event.key
}

function spaceAction(
  cell: GridFocusPosition["cell"],
  event: GridKey
): GridKeyAction | undefined {
  if (cell.column.id === rowDragColumnId) return { kind: "pickUpRow" }
  if (cell.column.id === rowSelectionColumnId) {
    return { kind: "toggleRowSelected" }
  }
  if (isExpanderCell(cell) && cell.row.getCanExpand()) {
    return { kind: "toggleExpanded" }
  }
  if (!event.shiftKey && getToggleCellEditor(cell)) {
    return { kind: "toggleValue" }
  }
  return undefined
}

/** Which action a key on a cell means; the order here is the order of precedence. */
export function getGridKeyAction(
  grid: AnyDataGrid,
  event: GridKey,
  { position, onCell, canOpenCellMenu }: GridKeyContext
): GridKeyAction | undefined {
  const cell = onCell ? position?.cell : undefined
  if (isSelectColumnKey(event) && position?.cell.column.getCanSelect()) {
    return { kind: "selectColumns" }
  }
  if (cell && event.key === " ") {
    const action = spaceAction(cell, event)
    if (action) return action
  }
  if (cell && canOpenCellMenu && isCellMenuKey(event)) {
    return { kind: "openCellMenu" }
  }
  if (event.key === "Escape" && grid.getHasPendingCut()) {
    return { kind: "cancelCut" }
  }
  const direction = grid.getFillDirectionForKey(event)
  if (direction) return { kind: "fill", direction }
  const action = grid.getEditHistoryActionForKey(event)
  if (action) return { kind: "history", action }
  const extend = grid.getCellRangeMoveForKey(event)
  if (extend) return { kind: "extendRange", move: extend }
  const startKey = editStartKey(event)
  if (
    cell &&
    startKey !== undefined &&
    cell.getCanEdit() &&
    !getToggleCellEditor(cell)
  ) {
    return { kind: "edit", startKey }
  }
  const move = grid.getFocusMoveForKey(event)
  if (!move) return undefined
  if (position && isExpanderCell(position.cell)) {
    const { row } = position.cell
    if (move === "right" && row.getCanExpand() && !row.getIsExpanded()) {
      return { kind: "toggleExpanded" }
    }
    if (move === "left" && row.getIsExpanded()) {
      return { kind: "toggleExpanded" }
    }
  }
  return { kind: "move", move }
}
