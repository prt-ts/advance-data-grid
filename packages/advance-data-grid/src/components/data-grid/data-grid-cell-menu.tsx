"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import type { CellMenuItem } from "@/headless/cell-menu-feature"
import type { GridCell } from "@/headless/features"
import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"
import { CellMenuControllerContext } from "@/shared/data-grid-cell-menu-controller"
import { DataGridColumnMenuItems } from "@/components/data-grid/data-grid-column-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
} from "@/components/ui/dropdown-menu"

export interface DataGridCellMenuContext<TData extends RowData = RowData> {
  cell: GridCell<TData>
  /** The items capabilities registered, after the grid's `cellMenuItems` option. */
  items: CellMenuItem[]
  close: () => void
}

export interface DataGridCellMenuProps<TData extends RowData = RowData> {
  /** Replaces the menu's content; default renders `items` with `DataGridCellMenuItems`. */
  children?: (context: DataGridCellMenuContext<TData>) => ReactNode
}

/** Renders cell menu items, with a separator between groups. */
export const DataGridCellMenuItems = DataGridColumnMenuItems

/** The cell menu: one per grid, opened by right-click, Shift+F10 or the Menu key on a cell. */
export function DataGridCellMenu<TData extends RowData = RowData>({
  children,
}: DataGridCellMenuProps<TData>) {
  const grid = useGridContext("DataGridCellMenu")
  const layout = useLayoutContext("DataGridCellMenu")
  const controller = useContext(CellMenuControllerContext)
  if (!controller) {
    throw new Error("DataGridCellMenu must be rendered inside <DataGridRoot>.")
  }
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    () => null
  )
  const popupRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => controller.register(), [controller])
  useLayoutEffect(() => {
    // a cell that scrolls out of the rendered window takes its menu with it
    if (state?.open && !controller.findCell(state.rowId, state.columnId)) {
      controller.close()
    }
  }, [controller, state, layout])

  const row = state ? grid.getRow(state.rowId, true) : undefined
  const cell = row
    ?.getAllCells()
    .find((candidate) => candidate.column.id === state?.columnId)
  if (!state || !cell) return null
  const close = () => controller.close()
  const context: DataGridCellMenuContext<TData> = {
    cell: cell as unknown as GridCell<TData>,
    items: cell.getCellMenuItems(controller.gridRef.current),
    close,
  }
  const { rowId, columnId, offset } = state

  return (
    <DropdownMenu
      open={state.open}
      onOpenChange={(open) => {
        if (!open) close()
      }}
      modal={false}
      onOpenChangeComplete={(open) => {
        if (open && state.keyboard) {
          popupRef.current
            ?.querySelector<HTMLElement>(
              '[role^="menuitem"]:not([aria-disabled="true"]):not([data-disabled])'
            )
            ?.focus()
        }
      }}
    >
      <DropdownMenuContent
        ref={popupRef}
        data-slot="data-grid-cell-menu"
        aria-label={grid.getText().cellMenu}
        className="w-max min-w-44"
        side="bottom"
        align="start"
        sideOffset={offset ? 0 : 2}
        anchor={{
          contextElement: controller.findCell(rowId, columnId) ?? undefined,
          getBoundingClientRect: () => {
            const rect =
              controller.findCell(rowId, columnId)?.getBoundingClientRect() ??
              new DOMRect()
            if (!offset) return rect
            return new DOMRect(rect.left + offset.x, rect.top + offset.y, 0, 0)
          },
        }}
      >
        {children ? (
          children(context)
        ) : (
          <DataGridCellMenuItems items={context.items} />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
