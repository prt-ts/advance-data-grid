import type { RowData } from "@tanstack/react-table"
import type { KeyboardEvent } from "react"

import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { toggleCellValue } from "@/shared/cell-toggle"
import type { CellMenuController } from "@/shared/data-grid-cell-menu-controller"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  getGridKeyAction,
  isHelpKey,
  type GridFocusPosition,
  type GridKeyAction,
} from "@/shared/data-grid-keys"
import type { FillMove } from "@/headless/fill-handle-feature"
import { isRowNavigation } from "@/headless/row-navigation-feature"
import { rowSelectionColumnId } from "@/shared/control-columns"
import { openOrEnterHelp } from "@/shared/help/help-dock"
import { getHeaderControls, moveInHeader } from "@/shared/header-controls"
import { activateRow, pressCellControl } from "@/shared/row-activation"
import { wrapTab } from "@/shared/tabbable"
import { inDetailRow, type GridFocusMoves } from "@/shared/use-grid-focus"

export interface GridKeyboard {
  grid: AnyDataGrid
  layout: DataGridVirtualizer<RowData>
  root: HTMLElement | null
  focus: GridFocusMoves
  cellMenu: CellMenuController
  canOpenCellMenu: boolean
  moveFill: (move: FillMove) => void
}

// The cell itself or a control in it; editable fields keep their own keys.
export function isCellKeyTarget(target: HTMLElement) {
  if (target.getAttribute("role") === "gridcell") return true
  if (!target.closest('[role="gridcell"]')) return false
  return !target.matches("input, textarea, select, [contenteditable]")
}

/** Runs a key pressed inside the Grid's scroll area. */
export function handleGridKeyDown(
  event: KeyboardEvent<HTMLDivElement>,
  keyboard: GridKeyboard
) {
  const { grid, root, focus, canOpenCellMenu } = keyboard
  const target = event.target as HTMLElement
  // Portalled popups (header filter) bubble here through the React tree.
  if (!root?.contains(target)) return
  // dnd-kit owns the keys while a header or row is being dragged
  if (root.querySelector("[data-dragging]")) return
  focus.cancelEnterDetail()
  if (inDetailRow(root, target)) {
    handleDetailKey(event, target, keyboard)
    return
  }
  if (
    isHelpKey(event) &&
    grid.getCanOpenHelp() &&
    !target.closest('[data-slot="data-grid-cell-editor"]')
  ) {
    event.preventDefault()
    openOrEnterHelp(grid)
    return
  }
  const header = target.closest('[role="columnheader"]')
  if (header && root.contains(header)) {
    handleHeaderKey(event, header, keyboard)
    return
  }
  if (event.key === "Tab") {
    if (focus.leaveByTab(target, event.shiftKey)) event.preventDefault()
    return
  }
  if (target !== root && !isCellKeyTarget(target)) return
  const { position } = focus
  const action = getGridKeyAction(
    grid,
    {
      key: event.key,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      isComposing: event.nativeEvent.isComposing,
      repeat: event.repeat,
    },
    {
      position,
      onCell: target === focus.getCellElement(),
      canOpenCellMenu,
      popupClosed: focus.getPopupClosed(),
      inRow: focus.getIsInRow(),
    }
  )
  if (action && runAction(action, position, target, event, keyboard)) {
    // for a fill, also keeps Ctrl+R from reloading the page
    event.preventDefault()
  }
}

// Returns whether the key is used up.
function runAction(
  action: GridKeyAction,
  position: GridFocusPosition | undefined,
  target: HTMLElement,
  event: KeyboardEvent<HTMLElement>,
  { grid, focus, cellMenu, moveFill }: GridKeyboard
) {
  switch (action.kind) {
    case "cancelCut":
      grid.cancelCut()
      return false
    case "fill":
      grid.fillCellRange(action.direction)
      return true
    case "moveFill":
      moveFill(action.move)
      return true
    case "clear":
      return grid.clearCellRangeValues() !== undefined
    case "selectAll":
      return grid.expandCellRangeToAll()
    case "selectRows":
      return grid.expandCellRangeToRows()
    case "history":
      if (grid[action.action]()) focus.reveal()
      return true
    case "extendRange":
      focus.extendRange(action.move)
      return true
    case "selectColumns":
      return grid.toggleCellRangeColumns()
    case "move":
      return focus.move(action.move)
    case "enterRow":
      return focus.enterRow(action.move)
    case "leaveRow":
      return focus.leaveRow(target)
    case "stay":
      return true
  }
  if (!position) return false
  const { cell } = position
  const { row } = cell
  switch (action.kind) {
    case "pickUpRow":
      pickUpRow(target)
      return true
    case "pressCell":
      return pressCellControl(target, event) || activateRow(row, event)
    case "activateRow":
      return activateRow(row, event)
    case "toggleRowSelected":
      if (row.getCanSelect()) {
        row.getToggleSelectedHandler()({
          target: { checked: !row.getIsSelected() },
          shiftKey: event.shiftKey,
        })
      }
      return true
    case "toggleExpanded":
      if (!row.getIsExpanded() && row.getHasDetailRow()) {
        focus.enterDetailWhenDrawn(row.id)
      }
      row.toggleExpanded()
      return true
    case "enterDetail":
      if (focus.enterDetail(row.id)) return true
      return isRowNavigation(grid) ? focus.enterRow() : focus.move("right")
    case "toggleValue":
      return toggleCellValue(cell)
    case "openCellMenu":
      cellMenu.open(row.id, cell.column.id, { keyboard: true })
      return true
    case "edit": {
      const { startKey } = action
      return cell.startEditing(startKey ? { startKey } : undefined)
    }
  }
}

// Tab stays inside a Detail Row until Escape goes back to its row
function handleDetailKey(
  event: KeyboardEvent<HTMLDivElement>,
  target: HTMLElement,
  { root, focus }: GridKeyboard
) {
  const detail = focus.getDetailAround(target)
  if (!root || !detail) return
  if (
    event.key === "Tab" &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
  ) {
    if (wrapTab(detail, target, event.shiftKey)) event.preventDefault()
    return
  }
  if (event.key !== "Escape" || event.nativeEvent.isComposing) return
  // an open dropdown closes first
  if (target.matches('[aria-haspopup][aria-expanded="true"]')) return
  event.preventDefault()
  focus.leaveDetail(detail)
}

// dnd-kit starts keyboard drags from a keydown on the handle itself
function pickUpRow(cellElement: HTMLElement) {
  const handle = cellElement.querySelector<HTMLButtonElement>(
    '[data-slot="data-grid-row-drag-handle"]'
  )
  if (!handle || handle.disabled) return
  handle.focus({ preventScroll: true })
  handle.dispatchEvent(
    new globalThis.KeyboardEvent("keydown", {
      key: " ",
      code: "Space",
      bubbles: true,
      cancelable: true,
    })
  )
}

function handleHeaderKey(
  event: KeyboardEvent<HTMLDivElement>,
  header: Element,
  { grid, layout, focus }: GridKeyboard
) {
  const place = focus.getHeaderPlace(header)
  const isGroup = header.hasAttribute("data-column-group")
  const column = layout.columns[place.index]
  if (event.target !== header) {
    if (event.key === "Escape") {
      event.preventDefault()
      focus.leaveHeader(header)
      return
    }
    if (
      event.key === "Tab" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      focus.isInHeader(header)
    ) {
      event.preventDefault()
      moveInHeader(header, event.target as Element, event.shiftKey)
      return
    }
  }
  if (event.key === "Tab") {
    if (focus.leaveByTab(header, event.shiftKey)) event.preventDefault()
    return
  }
  if (event.key === "Enter" || event.key === " ") {
    if (event.target !== header) return
    if (isGroup) {
      // Collapse or expand the group; Space on a reorderable group is dnd-kit's pick-up.
      const toggle = header.querySelector<HTMLElement>(
        '[data-slot="data-grid-column-group-toggle"]'
      )
      if (!toggle) return
      event.preventDefault()
      toggle.click()
      // The group's header is drawn again over its new columns.
      focus.keepHeader(place)
      return
    }
    if (column?.id === rowSelectionColumnId) {
      event.preventDefault()
      const checkbox = header.querySelector<HTMLElement>("[data-select-all]")
      if (checkbox) checkbox.click()
      else grid.toggleRowSelectAll()
      return
    }
    if (event.key === " ") {
      // only picks a column up, which dnd-kit has done by now
      event.preventDefault()
      return
    }
    const [control] = getHeaderControls(header)
    const modified = event.shiftKey || event.ctrlKey || event.metaKey
    const canSort = column?.getCanSort() === true
    if (!canSort && (!control || modified)) return
    event.preventDefault()
    // Shift/Ctrl/Cmd add the column to the sort, and stay on the header
    if (canSort) column.getToggleSortingHandler()?.(event)
    if (control && !modified) focus.enterHeader(header, control)
    return
  }
  if (event.altKey && event.key === "ArrowDown") {
    // Header controls stay out of the tab order; Alt+ArrowDown opens the filter.
    const filter = header.querySelector<HTMLElement>(
      '[data-slot="data-grid-header-filter"]'
    )
    if (!filter) return
    event.preventDefault()
    filter.click()
    return
  }
  if (
    event.altKey &&
    !isGroup &&
    (event.key === "ArrowLeft" || event.key === "ArrowRight")
  ) {
    // Alt+ArrowLeft/Right resizes the focused column, mirrored in RTL
    if (!column?.getCanResize()) return
    event.preventDefault()
    const wider =
      (event.key === "ArrowRight") === (grid.getDirection() !== "rtl")
    const { minSize = 20, maxSize = Number.MAX_SAFE_INTEGER } = column.columnDef
    const size = column.getSize() + (wider ? 10 : -10)
    grid.holdColumnsBefore(column.id)
    grid.setColumnSizing((previous) => ({
      ...previous,
      [column.id]: Math.min(maxSize, Math.max(minSize, size)),
    }))
    return
  }
  if (focus.moveFromHeader(place, grid.getFocusMoveForKey(event))) {
    event.preventDefault()
  }
}
