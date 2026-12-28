import type { RowData } from "@tanstack/react-table"
import type { MouseEvent } from "react"

import type { GridRow } from "@/headless/features"
import {
  isRowNavigation,
  type RowActivateEvent,
} from "@/headless/row-navigation-feature"
import { isCellControl, isFromPopup } from "@/shared/cell-range"
import { isControlColumn } from "@/shared/control-columns"
import { getTabbables } from "@/shared/tabbable"

/** Whether a click or Enter on the row does something. */
export function getOpensRow<TData extends RowData>(row: GridRow<TData>) {
  return row.getIsGrouped()
    ? row.getCanExpand()
    : row.table.options.onRowActivate !== undefined
}

/** Opens or closes a Group Row, and hands any other row to the host; false when neither applies. */
export function activateRow<TData extends RowData>(
  row: GridRow<TData>,
  event: RowActivateEvent
) {
  if (!getOpensRow(row)) return false
  if (row.getIsGrouped()) row.toggleExpanded()
  else row.table.options.onRowActivate?.(row, event)
  return true
}

// kept out of the tab order with tabIndex={-1}; not the Grid's own, which have their own keys
const untabbable =
  ':is(a[href], button, input):not(:disabled, [aria-hidden=true], [data-slot^="data-grid-"])'

/** Enter on a cell inside a row: presses its one control, or goes to the first of several; false when it has none. */
export function pressCellControl(
  cellElement: HTMLElement,
  { ctrlKey, metaKey, shiftKey }: RowActivateEvent
) {
  const controls = getTabbables(cellElement)
  const first =
    controls[0] ?? cellElement.querySelector<HTMLElement>(untabbable)
  if (!first) return false
  if (
    controls.length > 1 ||
    first.matches("input:not([type=checkbox]), textarea, select")
  ) {
    first.focus()
    return true
  }
  // not click(): Ctrl and Cmd open a link in a new tab
  first.dispatchEvent(
    new globalThis.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey,
      metaKey,
      shiftKey,
    })
  )
  return true
}

/** A click on a row in row navigation; clicks on its controls, and drags that select text, are not for the row. */
export function handleRowClick<TData extends RowData>(
  row: GridRow<TData>,
  event: MouseEvent<HTMLElement>
) {
  if (!isRowNavigation(row.table) || event.defaultPrevented) return
  // the second click of a double-click
  if (event.detail > 1 || isFromPopup(event)) return
  const element = event.currentTarget
  const target = event.target as Element
  if (isCellControl(target, element)) return
  // next to a checkbox or drag handle: a near miss, not a click on the row
  const cell = target.closest<HTMLElement>('[data-slot="data-grid-cell"]')
  if (isControlColumn(cell?.dataset.columnId)) return
  const selection = element.ownerDocument.getSelection()
  if (
    selection &&
    !selection.isCollapsed &&
    selection.containsNode(element, true)
  ) {
    return
  }
  activateRow(row, event)
}
