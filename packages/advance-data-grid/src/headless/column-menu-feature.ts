import {
  assignPrototypeAPIs,
  type CellData,
  type Column,
  type RowData,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"
import type { ReactNode } from "react"

import { fitColumnsToContent } from "@/headless/fit-column-to-content"
import type { DataGridText } from "@/headless/grid-text"
import type { GridColumn } from "@/headless/features"
import type { DataGridProperties } from "@/headless/grid-properties-feature"
import {
  getUngroupItems,
  type GroupLayout,
  type TableOptions_GroupTree,
} from "@/headless/group-tree-feature"

/** Where a header's column menu opens from. */
export type ColumnMenuTrigger = "both" | "button" | "contextmenu" | "none"

export interface ColumnMenuItem {
  /** Stable id, used to remove or reorder items (built-ins: `sortAscending`, `pinStart`, `hide`, ...). */
  id: string
  label: string
  /** Items with the same group sit together; a separator goes between groups. */
  group?: string
  icon?: ReactNode
  disabled?: boolean
  /** Set (true or false) to show the item as a checkbox item. */
  checked?: boolean
  onSelect?: () => void
  /** Makes the item a submenu. */
  items?: ColumnMenuItem[]
}

export interface ColumnMenuContext<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  table: Table<TFeatures, TData>
  column: Column<TFeatures, TData>
  /** The grid element, for items that measure the DOM (auto-size); null outside a rendered grid. */
  element: HTMLElement | null
}

/** A feature adds column menu items by defining `getColumnMenuItems` next to its TanStack hooks. */
export interface ColumnMenuItemProvider {
  getColumnMenuItems?: (context: ColumnMenuContext) => ColumnMenuItem[]
}

export interface TableOptions_ColumnMenu<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** Default `"both"`. */
  columnMenuTrigger?: ColumnMenuTrigger
  /** Add, remove or reorder items: receives the items capabilities registered and returns the menu's items. */
  columnMenuItems?: (
    items: ColumnMenuItem[],
    context: ColumnMenuContext<TFeatures, TData>
  ) => ColumnMenuItem[]
}

export interface ColumnDef_ColumnMenu {
  /** Overrides the grid's `columnMenuTrigger` for this column. */
  columnMenuTrigger?: ColumnMenuTrigger
}

export interface Column_ColumnMenu {
  getColumnMenuTrigger: () => ColumnMenuTrigger
  getColumnMenuItems: (element?: HTMLElement | null) => ColumnMenuItem[]
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnMenuFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnMenuFeature: TableOptions_ColumnMenu<TFeatures, TData>
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    columnMenuFeature: ColumnDef_ColumnMenu
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnMenuFeature: Column_ColumnMenu
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type MenuColumn = GridColumn<RowData> & {
  // stock columnGroupingFeature, once it is registered
  getCanGroup?: () => boolean
  getIsGrouped?: () => boolean
  toggleGrouping?: () => void
}
interface MenuTable {
  _features: Record<string, ColumnMenuItemProvider>
  options: TableOptions_ColumnMenu<TableFeatures, RowData> &
    TableOptions_GroupTree
  setProperties?: (
    updater: (old: DataGridProperties) => DataGridProperties
  ) => void
  getGroupTreeColumnId?: () => string | undefined
  getIsTreeData?: () => boolean
  atoms: { sorting: { get: () => unknown[] } }
  getVisibleLeafColumns: () => MenuColumn[]
  getText: () => DataGridText
}

function builtInItems({ column: anyColumn, element }: ColumnMenuContext) {
  const column = anyColumn as unknown as MenuColumn
  const table = column.table as unknown as MenuTable
  const text = table.getText()
  const items: ColumnMenuItem[] = []
  if (column.getCanSort()) {
    const sorted = column.getIsSorted()
    const only = table.atoms.sorting.get().length === 1
    items.push(
      {
        id: "sortAscending",
        label: text.columnMenuSortAscending,
        group: "sort",
        disabled: sorted === "asc" && only,
        onSelect: () => column.toggleSorting(false, false),
      },
      {
        id: "sortDescending",
        label: text.columnMenuSortDescending,
        group: "sort",
        disabled: sorted === "desc" && only,
        onSelect: () => column.toggleSorting(true, false),
      }
    )
    if (column.getCanMultiSort()) {
      items.push({
        id: "addToSort",
        label: text.columnMenuAddToSort,
        group: "sort",
        disabled: sorted !== false,
        onSelect: () => column.toggleSorting(undefined, true),
      })
    }
    items.push({
      id: "clearSort",
      label: text.columnMenuClearSort,
      group: "sort",
      disabled: sorted === false,
      onSelect: () => column.clearSorting(),
    })
  }
  if (column.getCanPin()) {
    const pinned = column.getIsPinned()
    items.push(
      {
        id: "pinStart",
        label: text.columnMenuPinStart,
        group: "pin",
        disabled: pinned === "start",
        onSelect: () => column.pin("start"),
      },
      {
        id: "pinEnd",
        label: text.columnMenuPinEnd,
        group: "pin",
        disabled: pinned === "end",
        onSelect: () => column.pin("end"),
      },
      {
        id: "unpin",
        label: text.columnMenuUnpin,
        group: "pin",
        disabled: pinned === false,
        onSelect: () => column.pin(false),
      }
    )
  }
  const resizable = table
    .getVisibleLeafColumns()
    .filter((other) => other.getCanResize())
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
  // cellRangeFeature may be left out
  if (column.getCanSelect?.()) {
    const selected = column.getIsSelected()
    items.push({
      id: "selectColumn",
      label: selected ? text.columnMenuUnselect : text.columnMenuSelect,
      group: "select",
      onSelect: () => (selected ? column.unselect() : column.select()),
    })
  }
  if (column.getCanGroup?.()) {
    const grouped = column.getIsGrouped?.() ?? false
    const inTree = table.options.groupLayout === "tree"
    // the features for it may be left out
    const canMakeTree =
      table.setProperties !== undefined &&
      table.getGroupTreeColumnId !== undefined &&
      !table.getIsTreeData?.() &&
      !(grouped && inTree)
    const setGroupLayout = (groupLayout: GroupLayout) =>
      table.setProperties?.((old) => ({ ...old, groupLayout }))
    items.push({
      id: "groupBy",
      label: grouped ? text.columnMenuUngroup : text.columnMenuGroupBy,
      group: "group",
      onSelect: () => {
        column.toggleGrouping?.()
        if (!grouped && inTree) setGroupLayout("columns")
      },
    })
    if (canMakeTree) {
      items.push({
        id: "makeTree",
        label: text.columnMenuMakeTree,
        group: "group",
        onSelect: () => {
          if (!grouped) column.toggleGrouping?.()
          setGroupLayout("tree")
        },
      })
    }
  }
  items.push(...getUngroupItems(column))
  if (column.getCanHide()) {
    items.push({
      id: "hide",
      label: text.columnMenuHide,
      group: "visibility",
      disabled: table.getVisibleLeafColumns().length <= 1,
      onSelect: () => column.toggleVisibility(false),
    })
  }
  return items
}

export const columnMenuFeature: TableFeature & ColumnMenuItemProvider = {
  getColumnMenuItems: builtInItems,
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnMenuFeature", prototype, table, {
      column_getColumnMenuTrigger: {
        fn: (column) =>
          (column.columnDef as ColumnDef_ColumnMenu).columnMenuTrigger ??
          (column.table as unknown as MenuTable).options.columnMenuTrigger ??
          "both",
      },
      column_getColumnMenuItems: {
        fn: (column, element?: HTMLElement | null) => {
          const grid = column.table as unknown as MenuTable
          const context = {
            table: column.table,
            column,
            element: element ?? null,
          } as unknown as ColumnMenuContext
          const items = Object.values(grid._features).flatMap(
            (feature) => feature.getColumnMenuItems?.(context) ?? []
          )
          return grid.options.columnMenuItems?.(items, context) ?? items
        },
      },
    })
  },
}
