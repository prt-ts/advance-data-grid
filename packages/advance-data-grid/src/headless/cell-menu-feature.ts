import {
  assignPrototypeAPIs,
  type Cell,
  type RowData,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import { downloadCsv } from "@/headless/csv-export"
import { fitColumnsToContent } from "@/headless/fit-column-to-content"
import type {
  DataGridInstance,
  GridCell,
  GridColumn,
} from "@/headless/features"

/** A cell menu item: the same shape as a column menu item. */
export type CellMenuItem = ColumnMenuItem

export interface CellMenuContext<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  table: Table<TFeatures, TData>
  /** The cell the menu opened on. */
  cell: Cell<TFeatures, TData, unknown>
  /** The grid element, for items that measure the DOM (auto-size); null outside a rendered grid. */
  element: HTMLElement | null
}

/** A feature adds cell menu items by defining `getCellMenuItems` next to its TanStack hooks. */
export interface CellMenuItemProvider {
  getCellMenuItems?: (context: CellMenuContext) => CellMenuItem[]
}

export interface TableOptions_CellMenu<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** Right-click, Shift+F10 and the Menu key open the cell menu. Default true. */
  enableCellMenu?: boolean
  /** Add, remove or reorder items: receives the items capabilities registered and returns the menu's items. */
  cellMenuItems?: (
    items: CellMenuItem[],
    context: CellMenuContext<TFeatures, TData>
  ) => CellMenuItem[]
}

export interface Cell_CellMenu {
  getCellMenuItems: (element?: HTMLElement | null) => CellMenuItem[]
}

declare module "@tanstack/table-core" {
  interface Plugins {
    cellMenuFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellMenuFeature: TableOptions_CellMenu<TFeatures, TData>
  }
  interface Cell_FeatureMap {
    cellMenuFeature: Cell_CellMenu
  }
}

interface MenuTable {
  _features: Record<string, CellMenuItemProvider>
  options: TableOptions_CellMenu<TableFeatures, RowData>
}

function builtInItems({ cell: anyCell, element }: CellMenuContext) {
  const cell = anyCell as unknown as GridCell<RowData>
  const grid = cell.table as unknown as DataGridInstance<RowData, unknown>
  const text = grid.getText()
  const { row, column } = cell
  const items: CellMenuItem[] = []
  if (!grid.getIsServerRowModel()) {
    items.push({
      id: "exportCsv",
      label: text.csvExportHeading,
      group: "export",
      onSelect: () => downloadCsv(grid),
    })
  }
  if (row.getCanPin() && !row.getIsGrouped()) {
    const pinned = row.getIsPinned()
    if (pinned !== "top") {
      items.push({
        id: "pinRowTop",
        label: text.cellMenuPinRowTop,
        group: "pinRow",
        onSelect: () => row.pin("top"),
      })
    }
    if (pinned !== "bottom") {
      items.push({
        id: "pinRowBottom",
        label: text.cellMenuPinRowBottom,
        group: "pinRow",
        onSelect: () => row.pin("bottom"),
      })
    }
    if (pinned) {
      items.push({
        id: "unpinRow",
        label: text.cellMenuUnpinRow,
        group: "pinRow",
        onSelect: () => row.pin(false),
      })
    }
  }
  const resizable = grid
    .getVisibleLeafColumns()
    .filter((other) => other.getCanResize()) as GridColumn<RowData>[]
  if (resizable.length > 0) {
    if (column.getCanResize()) {
      items.push({
        id: "autoSize",
        label: text.columnMenuAutoSize,
        group: "size",
        disabled: !element,
        onSelect: () => element && fitColumnsToContent(element, [column]),
      })
    }
    items.push({
      id: "autoSizeAll",
      label: text.columnMenuAutoSizeAll,
      group: "size",
      disabled: !element,
      onSelect: () => element && fitColumnsToContent(element, resizable),
    })
  }
  return items
}

export const cellMenuFeature: TableFeature & CellMenuItemProvider = {
  getCellMenuItems: builtInItems,
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellMenuFeature", prototype, table, {
      cell_getCellMenuItems: {
        fn: (cell, element?: HTMLElement | null) => {
          const grid = cell.table as unknown as MenuTable
          const context = {
            table: cell.table,
            cell,
            element: element ?? null,
          } as unknown as CellMenuContext
          const items = Object.values(grid._features).flatMap(
            (feature) => feature.getCellMenuItems?.(context) ?? []
          )
          return grid.options.cellMenuItems?.(items, context) ?? items
        },
      },
    })
  },
}
