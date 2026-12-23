"use client"

import type { RowData } from "@tanstack/react-table"
import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react"

import type { CellMenuItem } from "@/headless/cell-menu-feature"
import type { GridCell } from "@/headless/features"
import {
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { DataGridColumnMenuItems } from "@/components/data-grid/data-grid-column-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
} from "@/components/ui/dropdown-menu"

export interface CellMenuState {
  rowId: string
  columnId: string
  open: boolean
  /** Pointer position within the cell (right-click); undefined anchors below the cell. */
  offset: { x: number; y: number } | undefined
  keyboard: boolean
}

export class CellMenuController {
  state: CellMenuState | null = null
  private listeners = new Set<() => void>()
  private menus = 0

  constructor(readonly gridRef: RefObject<HTMLElement | null>) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = () => this.state

  /** A rendered `DataGridCellMenu` registers itself; without one the browser's menu stays. */
  register() {
    this.menus++
    return () => {
      this.menus--
    }
  }

  hasMenu() {
    return this.menus > 0
  }

  open(
    rowId: string,
    columnId: string,
    {
      offset,
      keyboard = false,
    }: { offset?: { x: number; y: number }; keyboard?: boolean } = {}
  ) {
    this.set({ rowId, columnId, open: true, offset, keyboard })
  }

  close() {
    if (this.state?.open) this.set({ ...this.state, open: false })
  }

  isOpenFor(rowId: string, columnId: string) {
    return (
      this.state?.open === true &&
      this.state.rowId === rowId &&
      this.state.columnId === columnId
    )
  }

  findCell(rowId: string, columnId: string) {
    return (
      this.gridRef.current?.querySelector<HTMLElement>(
        `[data-slot="data-grid-cell"][data-row-id="${CSS.escape(rowId)}"][data-column-id="${CSS.escape(columnId)}"]`
      ) ?? null
    )
  }

  private set(state: CellMenuState) {
    this.state = state
    for (const listener of this.listeners) listener()
  }
}

export const CellMenuControllerContext =
  createContext<CellMenuController | null>(null)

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
  const controller = use(CellMenuControllerContext)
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
