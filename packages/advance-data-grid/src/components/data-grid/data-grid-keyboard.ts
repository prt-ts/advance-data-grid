import type { RowData } from "@tanstack/react-table"
import type { KeyboardEvent } from "react"

import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { toggleCellValue } from "@/components/data-grid/data-grid-cell-editors"
import type { CellMenuController } from "@/components/data-grid/data-grid-cell-menu"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"
import {
  getGridKeyAction,
  type GridFocusPosition,
  type GridKeyAction,
} from "@/components/data-grid/data-grid-keys"
import { rowSelectionColumnId } from "@/components/data-grid/data-grid-row-selection"
import {
  inDetailRow,
  type GridFocusMoves,
} from "@/components/data-grid/use-grid-focus"

export interface GridKeyboard {
  grid: AnyDataGrid
  layout: DataGridVirtualizer<RowData>
  root: HTMLElement | null
  focus: GridFocusMoves
  cellMenu: CellMenuController
  canOpenCellMenu: boolean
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
  if (inDetailRow(root, target)) return
  const header = target.closest('[role="columnheader"]')
  if (header && root.contains(header)) {
    handleHeaderKey(event, header, keyboard)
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
    },
    { position, onCell: target === focus.getCellElement(), canOpenCellMenu }
  )
  if (action && runAction(action, position, target, event.shiftKey, keyboard)) {
    // for a fill, also keeps Ctrl+R from reloading the page
    event.preventDefault()
  }
}

// Returns whether the key is used up.
function runAction(
  action: GridKeyAction,
  position: GridFocusPosition | undefined,
  target: HTMLElement,
  shiftKey: boolean,
  { grid, focus, cellMenu }: GridKeyboard
) {
  switch (action.kind) {
    case "cancelCut":
      grid.cancelCut()
      return false
    case "fill":
      grid.fillCellRange(action.direction)
      return true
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
  }
  if (!position) return false
  const { cell } = position
  const { row } = cell
  switch (action.kind) {
    case "pickUpRow":
      pickUpRow(target)
      return true
    case "toggleRowSelected":
      if (row.getCanSelect()) {
        row.getToggleSelectedHandler()({
          target: { checked: !row.getIsSelected() },
          shiftKey,
        })
      }
      return true
    case "toggleExpanded":
      row.toggleExpanded()
      return true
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
    // Sort with the key's modifiers (Shift/Ctrl/Cmd add columns).
    const sort = column?.getCanSort()
      ? column.getToggleSortingHandler()
      : undefined
    if (sort) {
      event.preventDefault()
      sort(event)
    } else if (column?.id === rowSelectionColumnId) {
      event.preventDefault()
      const checkbox = header.querySelector<HTMLElement>("[data-select-all]")
      if (checkbox) checkbox.click()
      else grid.toggleRowSelectAll()
    }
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
