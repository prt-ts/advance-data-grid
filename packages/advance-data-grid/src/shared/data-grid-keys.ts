import type { RowData } from "@tanstack/react-table"

import type { DataGridFeatures } from "@/headless/features"
import type { EditHistoryAction } from "@/headless/edit-history-feature"
import type { FillDirection, FillMove } from "@/headless/fill-handle-feature"
import type {
  FocusMove,
  FocusPosition,
} from "@/headless/keyboard-navigation-feature"
import { isRowNavigation } from "@/headless/row-navigation-feature"
import { getCellToggle } from "@/shared/cell-toggle"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { rowDragColumnId, rowSelectionColumnId } from "@/shared/control-columns"
import { getOpensRow } from "@/shared/row-activation"

export type GridFocusPosition = FocusPosition<DataGridFeatures, RowData>

export interface GridKey {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
  isComposing?: boolean
  repeat?: boolean
}

export interface GridKeyContext {
  /** The Focused Cell. */
  position: GridFocusPosition | undefined
  /** Whether the key was pressed on the Focused Cell itself, not on a control in it. */
  onCell: boolean
  canOpenCellMenu: boolean
  /** Whether a popup editor just closed on this cell: Enter then goes on instead of opening it again. */
  popupClosed?: boolean
  /** Row navigation: whether the user went into the row, to its cells. */
  inRow?: boolean
}

/** What a key does on the Grid's cells. */
export type GridKeyAction =
  | { kind: "pickUpRow" }
  | { kind: "activateRow" }
  | { kind: "enterRow"; move?: FocusMove }
  | { kind: "leaveRow" }
  | { kind: "pressCell" }
  | { kind: "stay" }
  | { kind: "toggleRowSelected" }
  | { kind: "toggleExpanded" }
  | { kind: "enterDetail" }
  | { kind: "toggleValue" }
  | { kind: "openCellMenu" }
  | { kind: "cancelCut" }
  | { kind: "fill"; direction: FillDirection }
  | { kind: "moveFill"; move: FillMove }
  | { kind: "clear" }
  | { kind: "selectAll" }
  | { kind: "selectRows" }
  | { kind: "history"; action: EditHistoryAction }
  | { kind: "extendRange"; move: FocusMove }
  | { kind: "selectColumns" }
  | { kind: "edit"; startKey: string }
  | { kind: "move"; move: FocusMove }

const isCellMenuKey = (event: GridKey) =>
  event.key === "ContextMenu" ||
  (event.key === "F10" && event.shiftKey && !event.ctrlKey && !event.altKey) ||
  // Macs have no Menu key
  (event.key === "ArrowDown" &&
    event.altKey &&
    !event.shiftKey &&
    !event.ctrlKey &&
    !event.metaKey)

const isExpanderCell = (cell: GridFocusPosition["cell"]) =>
  cell.getIsTreeCell() || cell.getIsDetailToggleCell()

export const isSelectColumnKey = (event: GridKey) =>
  event.key === " " &&
  event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey &&
  !event.altKey

// moves past an expandable cell without opening or closing its row
const isPlainMoveKey = (event: GridKey) =>
  (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
  event.altKey &&
  !event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey

const isPrimary = (event: GridKey) =>
  (event.ctrlKey || event.metaKey) && !event.altKey

/** Ctrl/Cmd+/, also where a keyboard needs Shift for the slash. */
export const isHelpKey = (event: GridKey) =>
  (event.key === "/" || event.key === "?") && isPrimary(event)

const isSelectAllKey = (event: GridKey) =>
  event.key.toLowerCase() === "a" && !event.shiftKey && isPrimary(event)

const isSelectRowsKey = (event: GridKey) =>
  event.key === " " &&
  event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey

// a Mac's Delete key is Backspace
const isClearKey = (event: GridKey) =>
  (event.key === "Delete" || event.key === "Backspace") &&
  !event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey &&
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
  if (!event.shiftKey && isExpanderCell(cell) && cell.row.getCanExpand()) {
    return { kind: "toggleExpanded" }
  }
  if (!event.shiftKey && getCellToggle(cell)) {
    return { kind: "toggleValue" }
  }
  return undefined
}

// the row takes the key, whichever of its cells has the focus
function rowSpaceAction(
  { column, row }: GridFocusPosition["cell"],
  event: GridKey
): GridKeyAction | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey) return undefined
  if (column.id === rowDragColumnId) return { kind: "pickUpRow" }
  if (row.getCanSelect()) return { kind: "toggleRowSelected" }
  if (!event.shiftKey && row.getCanExpand()) return { kind: "toggleExpanded" }
  return undefined
}

const sidewaysMoves = new Set<FocusMove>([
  "left",
  "right",
  "rowStart",
  "rowEnd",
  "dataLeft",
  "dataRight",
])

// Up and Down move between rows; sideways goes into the row, and stays there until Escape
function rowMoveAction(
  { row }: GridFocusPosition["cell"],
  move: FocusMove,
  inRow: boolean,
  plain: boolean
): GridKeyAction | undefined {
  const sideways = sidewaysMoves.has(move)
  if (inRow) return sideways ? { kind: "move", move } : { kind: "stay" }
  if (!sideways) return { kind: "move", move }
  if (move === "right") {
    if (!plain && row.getCanExpand() && !row.getIsExpanded()) {
      return { kind: "toggleExpanded" }
    }
    if (!plain && row.getIsDetailRowOpen()) return { kind: "enterDetail" }
    return { kind: "enterRow" }
  }
  if (move === "left") {
    return !plain && row.getIsExpanded()
      ? { kind: "toggleExpanded" }
      : undefined
  }
  return { kind: "enterRow", move }
}

/** Which action a key on a cell means; the order here is the order of precedence. */
export function getGridKeyAction(
  grid: AnyDataGrid,
  event: GridKey,
  {
    position,
    onCell,
    canOpenCellMenu,
    popupClosed,
    inRow = false,
  }: GridKeyContext
): GridKeyAction | undefined {
  const cell = onCell ? position?.cell : undefined
  const byRow = isRowNavigation(grid)
  if (cell && byRow && !event.isComposing) {
    // Ctrl and Cmd too: the host can open a new tab
    if (event.key === "Enter" && !event.altKey) {
      // a key held down opens the row once
      if (event.repeat) return { kind: "stay" }
      if (inRow) return { kind: "pressCell" }
      return { kind: getOpensRow(cell.row) ? "activateRow" : "enterRow" }
    }
    if (event.key === " ") return rowSpaceAction(cell, event)
  }
  if (byRow && inRow && event.key === "Escape") return { kind: "leaveRow" }
  if (isSelectColumnKey(event) && position?.cell.column.getCanSelect()) {
    return { kind: "selectColumns" }
  }
  if (cell && event.key === " ") {
    const action = spaceAction(cell, event)
    if (action) return action
    if (isSelectRowsKey(event)) return { kind: "selectRows" }
  }
  if (isSelectAllKey(event)) return { kind: "selectAll" }
  if (cell && isClearKey(event)) return { kind: "clear" }
  if (cell && canOpenCellMenu && isCellMenuKey(event)) {
    return { kind: "openCellMenu" }
  }
  if (event.key === "Escape" && grid.getHasPendingCut()) {
    return { kind: "cancelCut" }
  }
  const fillMove = grid.getFillMoveForKey(event)
  if (fillMove) return { kind: "moveFill", move: fillMove }
  const direction = grid.getFillDirectionForKey(event)
  if (direction) return { kind: "fill", direction }
  const action = byRow ? undefined : grid.getEditHistoryActionForKey(event)
  if (action) return { kind: "history", action }
  const extend = grid.getCellRangeMoveForKey(event)
  if (extend) return { kind: "extendRange", move: extend }
  const enters =
    event.key === "Enter" && !event.altKey && !event.ctrlKey && !event.metaKey
  const startKey = editStartKey(event)
  if (
    cell &&
    !(enters && popupClosed) &&
    startKey !== undefined &&
    cell.getCanEdit() &&
    !getCellToggle(cell)
  ) {
    return { kind: "edit", startKey }
  }
  if (cell && enters && !event.isComposing) {
    return { kind: "move", move: grid.getEnterMove(event.shiftKey) }
  }
  // Tab leaves the Grid
  if (event.key === "Tab") return undefined
  if (isPlainMoveKey(event)) {
    const move = grid.getFocusMoveForKey({ ...event, altKey: false })
    if (move && byRow && position) {
      return rowMoveAction(position.cell, move, inRow, true)
    }
    return move && { kind: "move", move }
  }
  const move = grid.getFocusMoveForKey(event)
  if (!move) return undefined
  if (byRow && position) {
    return rowMoveAction(position.cell, move, inRow, false)
  }
  if (position && isExpanderCell(position.cell)) {
    const { row } = position.cell
    if (move === "right" && row.getCanExpand() && !row.getIsExpanded()) {
      return { kind: "toggleExpanded" }
    }
    if (move === "right" && row.getIsDetailRowOpen()) {
      return { kind: "enterDetail" }
    }
    if (move === "left" && row.getIsExpanded()) {
      return { kind: "toggleExpanded" }
    }
  }
  return { kind: "move", move }
}
