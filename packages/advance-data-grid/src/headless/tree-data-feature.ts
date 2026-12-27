import {
  assignPrototypeAPIs,
  assignTableAPIs,
  constructRow,
  createCoreRowModel,
  makeObjectMap,
  skipFirstRun,
  tableMemo,
  type Column,
  type Row,
  type RowData,
  type RowModel,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { getDefaultToggleColumn } from "@/headless/toggle-column"

export interface TableOptions_TreeData<TData extends RowData> {
  /** Tree Data from a parent path: each row's path from the root, ending with its own key. */
  getDataPath?: (row: TData) => ReadonlyArray<string>
  /** The column that shows the tree, also of groups with `groupLayout="tree"`; the first visible data column that isn't grouped when omitted. */
  treeColumnId?: string
}

export interface Table_TreeData {
  /** True when rows come from `getSubRows` or `getDataPath`. */
  getIsTreeData: () => boolean
}

export interface Cell_TreeData {
  /** True when this cell shows its row's place in the tree, of Tree Data or of groups. */
  getIsTreeCell: () => boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    treeDataFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    treeDataFeature: TableOptions_TreeData<TData>
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    treeDataFeature: Table_TreeData
  }
  interface Cell_FeatureMap {
    treeDataFeature: Cell_TreeData
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyTable = Table<TableFeatures, RowData>
type AnyRow = Row<TableFeatures, RowData>
type TreeDataTable = AnyTable & {
  options: TableOptions_TreeData<RowData> & {
    getSubRows?: (row: RowData, index: number) => unknown
  }
  getIsTreeData: () => boolean
  getGroupTreeColumnId?: () => string | undefined
  getVisibleLeafColumns?: () => Column<TableFeatures, RowData>[]
}

export const treeDataFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as TreeDataTable
    assignTableAPIs("treeDataFeature", table, {
      table_getIsTreeData: {
        fn: () => Boolean(grid.options.getSubRows ?? grid.options.getDataPath),
      },
    })
  },
  assignCellPrototype: (prototype, table) => {
    assignPrototypeAPIs("treeDataFeature", prototype, table, {
      cell_getIsTreeCell: {
        fn: (cell) => {
          const grid = cell.table as unknown as TreeDataTable
          if (!grid.getIsTreeData()) {
            return cell.column.id === grid.getGroupTreeColumnId?.()
          }
          const treeColumnId =
            grid.options.treeColumnId ??
            getDefaultToggleColumn(
              grid.getVisibleLeafColumns?.() ?? grid.getAllLeafColumns()
            )?.id
          return cell.column.id === treeColumnId
        },
      },
    })
  },
}

/** Core row model that also builds Tree Data from `getDataPath`. */
export function createTreeDataCoreRowModel() {
  return <TFeatures extends TableFeatures, TData extends RowData>(
    table: Table<TFeatures, TData>
  ): (() => RowModel<TFeatures, TData>) => {
    const grid = table as unknown as TreeDataTable
    const fromSubRows = createCoreRowModel<TFeatures, TData>()(table)
    const fromPaths = tableMemo({
      feature: "treeDataFeature",
      table,
      fnName: "table.getCoreRowModel",
      memoDeps: () => [table.options.data],
      fn: () =>
        buildFromPaths(grid, table.options.data) as unknown as RowModel<
          TFeatures,
          TData
        >,
      onAfterUpdate: skipFirstRun(() => {
        const resets = table as unknown as Record<
          string,
          (() => void) | undefined
        >
        resets.autoResetExpanded?.()
        resets.autoResetPageIndex?.()
        resets.autoResetSorting?.()
        resets.autoResetCellSelection?.()
      }),
    })
    return () => (grid.options.getDataPath ? fromPaths() : fromSubRows())
  }
}

const pathKey = (path: ReadonlyArray<string>) => JSON.stringify(path)

function buildFromPaths(
  table: TreeDataTable,
  data: ReadonlyArray<RowData>
): RowModel<TableFeatures, RowData> {
  const getDataPath = table.options.getDataPath!
  const paths = data.map((row) => getDataPath(row))
  const byPath = new Map<string, RowData>()
  data.forEach((row, i) => byPath.set(pathKey(paths[i]!), row))

  const roots: RowData[] = []
  const children = new Map<RowData, RowData[]>()
  data.forEach((row, i) => {
    const path = paths[i]!
    let parent: RowData | undefined
    for (let n = path.length - 1; n > 0 && !parent; n--) {
      parent = byPath.get(pathKey(path.slice(0, n)))
    }
    if (!parent) roots.push(row)
    else if (children.has(parent)) children.get(parent)!.push(row)
    else children.set(parent, [row])
  })

  const model: RowModel<TableFeatures, RowData> = {
    rows: [],
    flatRows: [],
    rowsById: makeObjectMap(),
  }
  const access = (
    originals: RowData[],
    depth: number,
    parent?: AnyRow
  ): AnyRow[] =>
    originals.map((original, i) => {
      const row = constructRow(
        table,
        table.getRowId(original, i, parent),
        original,
        i,
        depth,
        undefined,
        parent?.id
      )
      model.flatRows.push(row)
      model.rowsById[row.id] = row
      const kids = children.get(original)
      if (kids) {
        row.originalSubRows = kids
        row.subRows = access(kids, depth + 1, row)
      }
      return row
    })
  model.rows = access(roots, 0)
  return model
}
