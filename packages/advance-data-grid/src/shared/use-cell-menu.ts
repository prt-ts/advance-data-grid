"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useContext,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import type { CellMenuItem } from "@/headless/cell-menu-feature"
import type { GridCell } from "@/headless/features"
import { CellMenuControllerContext } from "@/shared/data-grid-cell-menu-controller"
import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"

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

// an item may have removed the row, while the menu still closes
function findRow(grid: ReturnType<typeof useGridContext>, rowId: string) {
  try {
    return grid.getRow(rowId, true)
  } catch {
    return undefined
  }
}

/** The Grid's one cell menu: which cell it is for and what it offers; undefined until it first opens. */
export function useCellMenu<TData extends RowData>() {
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

  useLayoutEffect(() => controller.register(), [controller])
  useLayoutEffect(() => {
    // a cell that scrolls out of the rendered window takes its menu with it
    if (state?.open && !controller.findCell(state.rowId, state.columnId)) {
      controller.close()
    }
  }, [controller, state, layout])

  const row = state ? findRow(grid, state.rowId) : undefined
  const cell = row
    ?.getAllCells()
    .find((candidate) => candidate.column.id === state?.columnId)
  if (!state || !cell) return undefined
  const context: DataGridCellMenuContext<TData> = {
    cell: cell as unknown as GridCell<TData>,
    items: cell.getCellMenuItems(controller.gridRef.current),
    close: () => controller.close(),
  }
  return {
    ...state,
    label: grid.getText().cellMenu,
    context,
    findCell: () => controller.findCell(state.rowId, state.columnId),
  }
}
