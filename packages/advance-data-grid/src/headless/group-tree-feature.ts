import {
  assignTableAPIs,
  createSortedRowModel,
  type Cell,
  type Column,
  type ColumnSort,
  type RowData,
  type RowModel,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import type { ColumnMenuItem } from "@/headless/column-menu-feature"
import type { DataGridProperties } from "@/headless/grid-properties-feature"
import type { DataGridText } from "@/headless/grid-text"
import { getDefaultToggleColumn } from "@/headless/toggle-column"

export type GroupLayout = "columns" | "tree"

export interface TableOptions_GroupTree {
  /** `"tree"` shows the groups as a tree inside one column and hides the grouped columns; `"columns"` keeps a column for each. `"columns"` when omitted. Users switch in the column menu. */
  groupLayout?: GroupLayout
  /** Keeps the row of an open group, or of a parent in Tree Data, at the top while the rows under it scroll. `true` when omitted. */
  stickyGroups?: boolean
}

export interface Table_GroupTree {
  /** The column that shows the groups as a tree; `undefined` when they aren't. */
  getGroupTreeColumnId: () => string | undefined
}

export interface Cell_GroupTree {
  /** For the cell that names a Group Row: the grouped column's cell. In a tree that is another column's cell. */
  getGroupCell: () => Cell<TableFeatures, RowData, unknown> | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    groupTreeFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    groupTreeFeature: TableOptions_GroupTree
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    groupTreeFeature: Table_GroupTree
  }
  interface Cell_FeatureMap {
    groupTreeFeature: Cell_GroupTree
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type Visibility = Record<string, boolean>
interface Atom<TValue> {
  get: () => TValue
  subscribe?: (...args: never[]) => unknown
  /** The state itself; a saved layout holds this. */
  source?: Atom<TValue>
}
type TreeColumn = Column<TableFeatures, RowData> & {
  getIsGrouped?: () => boolean
  getCanGroup?: () => boolean
  toggleGrouping: () => void
}
interface TreeTable {
  options: TableOptions_GroupTree & {
    treeColumnId?: string
    columns: unknown
  }
  atoms: {
    grouping?: Atom<string[]>
    columnVisibility?: Atom<Visibility>
    pivot?: Atom<{ enabled: boolean }>
    sorting?: Atom<ColumnSort[]>
  }
  getAllLeafColumns: () => TreeColumn[]
  getVisibleLeafColumns: () => TreeColumn[]
  getColumn: (id: string) => TreeColumn | undefined
  getIsTreeData?: () => boolean
  getText: () => DataGridText
  setProperties?: (
    updater: (old: DataGridProperties) => DataGridProperties
  ) => void
  groupByColumn: (columnId: string) => void
  setGrouping: (updater: (old: string[]) => string[]) => void
  getGroupTreeColumnId?: () => string | undefined
}
const asTree = (table: unknown) => table as TreeTable

function treeGrouping(table: TreeTable): string[] {
  if (table.options.groupLayout !== "tree" || table.getIsTreeData?.()) return []
  return table.atoms.grouping?.get() ?? []
}

/** The tree needs a column to sit in: the first grouped one stays when no other can hold it. */
function keepsFirstGroup(
  table: TreeTable,
  grouping: string[],
  visibility: Visibility
) {
  return (
    table.atoms.pivot?.get().enabled === true ||
    !table
      .getAllLeafColumns()
      .some(
        ({ id, accessorFn }) =>
          (accessorFn || id === table.options.treeColumnId) &&
          !grouping.includes(id) &&
          visibility[id] !== false
      )
  )
}

type AnyCell = Cell<TableFeatures, RowData, unknown>

function getGroupCell(cell: AnyCell): AnyCell | undefined {
  const { groupingColumnId } = cell.row as { groupingColumnId?: string }
  if (groupingColumnId === undefined) return undefined
  const table = asTree(cell.table)
  const shownIn = table.getGroupTreeColumnId?.() ?? groupingColumnId
  return cell.column.id === shownIn
    ? cell.row.getAllCellsByColumnId()[groupingColumnId]
    : undefined
}

/** The cell whose value this one shows: another column's when it names a group in a tree. */
export function getShownCell<TCell>(cell: TCell): TCell {
  const { getGroupCell } = cell as { getGroupCell?: () => TCell | undefined }
  return getGroupCell?.call(cell) ?? cell
}

/** Sorting the tree's column sorts the groups by name too. */
export function createGroupTreeSortedRowModel() {
  return <TFeatures extends TableFeatures, TData extends RowData>(
    table: Table<TFeatures, TData>
  ): (() => RowModel<TFeatures, TData>) => {
    const grid = asTree(table)
    let last: { deps: unknown[]; sorting: ColumnSort[] } | undefined
    const get = () => {
      const sorting = grid.atoms.sorting?.get() ?? []
      const grouping = treeGrouping(grid)
      if (!sorting.length || !grouping.length) return sorting
      const treeColumnId = grid.getGroupTreeColumnId?.()
      const deps = [sorting, grouping, treeColumnId]
      if (!last || deps.some((dep, i) => dep !== last!.deps[i])) {
        last = {
          deps,
          sorting: sorting.flatMap((sort) =>
            sort.id === treeColumnId
              ? [...grouping.map((id) => ({ ...sort, id })), sort]
              : [sort]
          ),
        }
      }
      return last.sorting
    }
    const atoms = Object.create(table.atoms, { sorting: { value: { get } } })
    return createSortedRowModel<TFeatures, TData>()(
      Object.create(table, { atoms: { value: atoms } })
    )
  }
}

/** The tree's column ungroups the grouped columns, which have no header of their own. */
export function getUngroupItems(column: {
  id: string
  table: unknown
}): ColumnMenuItem[] {
  const table = asTree(column.table)
  const text = table.getText()
  const grouping = treeGrouping(table)
  if (table.getGroupTreeColumnId?.() !== column.id) return []
  return grouping
    .filter((id) => id !== column.id && table.getColumn(id))
    .map((id) => {
      const { header } = table.getColumn(id)!.columnDef
      return {
        id: `ungroup:${id}`,
        label: text.columnMenuUngroupColumn({
          column: typeof header === "string" ? header : id,
        }),
        group: "group",
        onSelect: () =>
          table.setGrouping((old) => old.filter((other) => other !== id)),
      }
    })
}

export const groupTreeFeature: TableFeature = {
  // `columnVisibility` state keeps only what the user hid; everything that draws reads this atom
  initTableInstanceData: (anyTable) => {
    const table = asTree(anyTable)
    const source = table.atoms.columnVisibility
    if (!source) return
    let last: { deps: unknown[]; visibility: Visibility } | undefined
    table.atoms.columnVisibility = {
      get: () => {
        const visibility = source.get()
        const grouping = treeGrouping(table)
        if (!grouping.length) return visibility
        const deps = [
          visibility,
          grouping,
          table.atoms.pivot?.get(),
          table.options.columns,
          table.options.treeColumnId,
        ]
        if (!last || deps.some((dep, i) => dep !== last!.deps[i])) {
          const keepsFirst = keepsFirstGroup(table, grouping, visibility)
          last = {
            deps,
            visibility: {
              ...visibility,
              ...Object.fromEntries(
                grouping.map((id, index) => [id, keepsFirst && index === 0])
              ),
            },
          }
        }
        return last.visibility
      },
      subscribe: source.subscribe?.bind(source),
      source,
    }
  },
  constructTableAPIs: (anyTable) => {
    const table = asTree(anyTable)
    assignTableAPIs("groupTreeFeature", anyTable, {
      table_getGroupTreeColumnId: {
        fn: () => {
          const grouping = treeGrouping(table)
          if (!grouping.length) return undefined
          const columns = table.getVisibleLeafColumns()
          const isShown = (id?: string) =>
            columns.some((column) => column.id === id)
          // still there: no other column could hold the tree
          if (isShown(grouping[0])) return grouping[0]
          const { treeColumnId } = table.options
          return isShown(treeColumnId)
            ? treeColumnId
            : getDefaultToggleColumn(columns)?.id
        },
      },
    })
  },
  assignColumnPrototype: (prototype) => {
    const base = prototype as { getCanHide?: (this: TreeColumn) => boolean }
    const { getCanHide } = base
    if (!getCanHide) return
    // a grouped column that the tree replaces can't be shown
    base.getCanHide = function () {
      return (
        getCanHide.call(this) &&
        !treeGrouping(asTree(this.table)).includes(this.id)
      )
    }
  },
  assignCellPrototype: (prototype) => {
    const base = prototype as unknown as {
      getIsGrouped: (this: AnyCell) => boolean
      getIsAggregated: (this: AnyCell) => boolean
      getIsPlaceholder: (this: AnyCell) => boolean
      getFormattedValue: (this: AnyCell) => string
      getGroupCell: (this: AnyCell) => AnyCell | undefined
    }
    const { getIsGrouped, getIsAggregated, getIsPlaceholder } = base
    const { getFormattedValue } = base
    base.getGroupCell = function () {
      return getGroupCell(this)
    }
    base.getIsGrouped = function () {
      return getGroupCell(this) !== undefined || getIsGrouped.call(this)
    }
    base.getIsAggregated = function () {
      return !getGroupCell(this) && getIsAggregated.call(this)
    }
    base.getIsPlaceholder = function () {
      return !getGroupCell(this) && getIsPlaceholder.call(this)
    }
    base.getFormattedValue = function () {
      return getFormattedValue.call(getShownCell(this))
    }
  },
}
