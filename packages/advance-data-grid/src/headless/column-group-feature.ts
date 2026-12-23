import {
  assignPrototypeAPIs,
  type CellData,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

export type ColumnGroupShow = "expanded" | "collapsed"

export interface ColumnDef_ColumnGroup {
  /** On a Column Group: it can collapse to its summary columns. Collapse is `columnVisibility`: when you control it, hide the `columnGroupShow: "collapsed"` columns of expanded groups yourself. */
  collapsible?: boolean
  /** On a collapsible Column Group: it starts collapsed. */
  initiallyCollapsed?: boolean
  /** On a column inside a collapsible group: show it only while the group is expanded or collapsed. Unset = always. */
  columnGroupShow?: ColumnGroupShow
}

export interface Column_ColumnGroup {
  getCanCollapseGroup: () => boolean
  getIsGroupCollapsed: () => boolean
  /** Collapses or expands the group by updating `columnVisibility`; no value flips it. */
  toggleGroupCollapsed: (collapsed?: boolean) => void
  getToggleGroupCollapsedHandler: () => () => void
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnGroupFeature: TableFeature
  }
  interface ColumnDef_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData,
  > {
    columnGroupFeature: ColumnDef_ColumnGroup
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnGroupFeature: Column_ColumnGroup
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type Visibility = Record<string, boolean>

interface GroupColumn {
  id: string
  depth: number
  columns: GroupColumn[]
  columnDef: ColumnDef_ColumnGroup
  getIsVisible: () => boolean
}
interface GroupTable {
  initialState: { columnVisibility?: Visibility }
  baseAtoms: { columnVisibility?: { set: (value: Visibility) => void } }
  getAllFlatColumns: () => GroupColumn[]
  setColumnVisibility: (updater: Updater<Visibility>) => void
}

function groupParts(column: GroupColumn) {
  const children = column.columns
  if (!children.some((child) => child.columnDef.columnGroupShow)) {
    return { detail: children.slice(1), summary: [] }
  }
  return {
    detail: children.filter(
      (child) => child.columnDef.columnGroupShow === "expanded"
    ),
    summary: children.filter(
      (child) => child.columnDef.columnGroupShow === "collapsed"
    ),
  }
}

function canCollapse(column: GroupColumn) {
  return (
    column.columnDef.collapsible === true &&
    groupParts(column).detail.length > 0
  )
}

function show(column: GroupColumn, shown: boolean, next: Visibility) {
  if (!column.columns.length) {
    next[column.id] = shown
    return
  }
  for (const child of column.columns) show(child, shown, next)
  if (shown && canCollapse(column)) {
    layOut(column, column.columnDef.initiallyCollapsed === true, next)
  }
}

function layOut(column: GroupColumn, collapsed: boolean, next: Visibility) {
  const { detail, summary } = groupParts(column)
  for (const child of detail) show(child, !collapsed, next)
  for (const child of summary) show(child, collapsed, next)
}

function initialVisibility(columns: GroupColumn[]) {
  const visibility: Visibility = {}
  const groups = columns.filter(canCollapse).sort((a, b) => b.depth - a.depth)
  for (const group of groups) {
    layOut(group, group.columnDef.initiallyCollapsed === true, visibility)
  }
  return groups.length ? visibility : undefined
}

function isCollapsed(column: GroupColumn) {
  return (
    canCollapse(column) &&
    groupParts(column).detail.every((child) => !child.getIsVisible())
  )
}

function toggle(column: GroupColumn, table: GroupTable, collapsed?: boolean) {
  if (!canCollapse(column)) return
  const next = collapsed ?? !isCollapsed(column)
  table.setColumnVisibility((old) => {
    const visibility = { ...old }
    layOut(column, next, visibility)
    return visibility
  })
}

export const columnGroupFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as GroupTable
    const defaults = initialVisibility(grid.getAllFlatColumns())
    if (!defaults) return
    const visibility = { ...defaults, ...grid.initialState.columnVisibility }
    grid.initialState.columnVisibility = visibility
    grid.baseAtoms.columnVisibility?.set(visibility)
  },
  assignColumnPrototype: (prototype, table) => {
    const grid = table as unknown as GroupTable
    assignPrototypeAPIs("columnGroupFeature", prototype, table, {
      column_getCanCollapseGroup: {
        fn: (column) => canCollapse(column as unknown as GroupColumn),
      },
      column_getIsGroupCollapsed: {
        fn: (column) => isCollapsed(column as unknown as GroupColumn),
      },
      column_toggleGroupCollapsed: {
        fn: (column, collapsed?: boolean) =>
          toggle(column as unknown as GroupColumn, grid, collapsed),
      },
      column_getToggleGroupCollapsedHandler: {
        fn: (column) => () => toggle(column as unknown as GroupColumn, grid),
      },
    })
  },
}
