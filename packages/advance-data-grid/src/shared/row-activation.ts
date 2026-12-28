import type { RowData } from "@tanstack/react-table"
import type { MouseEvent } from "react"

import type { GridRow } from "@/headless/features"
import {
  isRowNavigation,
  type RowActivateEvent,
} from "@/headless/row-navigation-feature"
import { isCellControl, isFromPopup } from "@/shared/cell-range"
import { isControlColumn } from "@/shared/control-columns"

/** Opens or closes a Group Row, and hands any other row to the host; false when neither applies. */
export function activateRow<TData extends RowData>(
  row: GridRow<TData>,
  event: RowActivateEvent
) {
  if (row.getIsGrouped()) {
    if (!row.getCanExpand()) return false
    row.toggleExpanded()
    return true
  }
  const { onRowActivate } = row.table.options
  onRowActivate?.(row, event)
  return onRowActivate !== undefined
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
