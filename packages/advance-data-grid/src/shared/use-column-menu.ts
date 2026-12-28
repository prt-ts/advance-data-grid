"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type { GridColumn } from "@/headless/features"
import { useColumnMenuController } from "@/shared/data-grid-column-menu-controller"
import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"
import { FocusContext } from "@/shared/data-grid-focus"

export interface DataGridColumnMenuContext<TData extends RowData = RowData> {
  column: GridColumn<TData>
  /** The items capabilities registered, after the grid's `columnMenuItems` option. */
  items: ColumnMenuItem[]
  close: () => void
}

export interface DataGridColumnMenuProps<TData extends RowData = RowData> {
  /** Replaces the menu's content; default renders `items` with `DataGridColumnMenuItems`. */
  children?: (context: DataGridColumnMenuContext<TData>) => ReactNode
}

/** Items made for a column, such as `ungroup:status`, share one icon. */
export const getItemIcon = <TIcon>(
  icons: Record<string, TIcon>,
  itemId: string
) => {
  const key = itemId.split(":")[0]!
  return Object.hasOwn(icons, key) ? icons[key] : undefined
}

/** The Grid's one column menu: which column it is for and what it offers; undefined until it first opens. */
export function useColumnMenu<TData extends RowData>() {
  const grid = useGridContext("DataGridColumnMenu")
  const layout = useLayoutContext("DataGridColumnMenu")
  const controller = useColumnMenuController("DataGridColumnMenu")
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    () => null
  )
  const column = state ? grid.getColumn(state.columnId) : undefined
  const focus = useContext(FocusContext)
  const focusInCells = useRef(false)

  useLayoutEffect(() => {
    // A header that leaves the column window takes its menu with it.
    if (state?.open && !controller.findHeader(state.columnId)) {
      controller.close()
    }
  }, [controller, state, layout])

  const takeReturnsFocus = useCallback(() => {
    const returns = !focusInCells.current
    focusInCells.current = false
    return returns
  }, [])

  if (!state || !column) return undefined
  const { header } = column.columnDef
  const context: DataGridColumnMenuContext<TData> = {
    column: column as unknown as GridColumn<TData>,
    items: column.getColumnMenuItems(controller.gridRef.current).map((item) =>
      item.id === "selectColumn"
        ? {
            ...item,
            onSelect: () => {
              const unselects = column.getIsOnlySelected()
              item.onSelect?.()
              focusInCells.current = true
              if (unselects) {
                controller.findHeader(column.id)?.focus({ preventScroll: true })
              } else focus?.focusCells([column.id])
            },
          }
        : item
    ),
    close: () => controller.close(),
  }
  return {
    ...state,
    label: typeof header === "string" ? header : column.id,
    context,
    findHeader: () => controller.findHeader(state.columnId),
    /** Whether closing gives focus back; false once after an item moved it to the cells. */
    takeReturnsFocus,
  }
}

/** Whether a press was on the menu's own ⋮ button, which toggles it on click. */
export const isColumnMenuButton = (
  target: EventTarget | null,
  columnId: string
) =>
  target instanceof Element &&
  target.closest(
    `[data-slot="data-grid-column-menu-button"][data-column-menu-for="${CSS.escape(columnId)}"]`
  ) !== null

export function focusFirstMenuItem(popup: HTMLElement | null) {
  popup
    ?.querySelector<HTMLElement>(
      '[role^="menuitem"]:not([aria-disabled="true"]):not([data-disabled])'
    )
    ?.focus()
}
