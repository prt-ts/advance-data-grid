import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

export interface Table_RowGrouping {
  /** Groups rows by a column at `index` in the grouping order (default last); moves it if already grouped. */
  groupByColumn: (columnId: string, index?: number) => void
  /** True when Row Grouping is active (grouping holds at least one column). */
  getIsRowGrouping: () => boolean
}

export interface Row_RowGrouping {
  /** For a Group Row: how many data rows it holds, nested groups included. 0 for other rows. */
  getGroupChildCount: () => number
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    rowGroupingFeature: TableFeature
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowGroupingFeature: Table_RowGrouping
  }
  interface Row_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowGroupingFeature: Row_RowGrouping
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface GroupingTable {
  atoms: { grouping?: { get: () => string[] } }
  setGrouping: (updater: Updater<string[]>) => void
}
interface GroupingRow {
  subRows: GroupingRow[]
  groupingColumnId?: string
}

export function moveGroupingColumn(
  grouping: ReadonlyArray<string>,
  columnId: string,
  index = grouping.length
): string[] {
  const next = grouping.filter((id) => id !== columnId)
  next.splice(Math.max(0, Math.min(index, next.length)), 0, columnId)
  return next
}

const childCounts = new WeakMap<GroupingRow, number>()

function countDataRows(row: GroupingRow): number {
  let count = childCounts.get(row)
  if (count !== undefined) return count
  count = 0
  for (const child of row.subRows) {
    count += child.groupingColumnId === undefined ? 1 : countDataRows(child)
  }
  childCounts.set(row, count)
  return count
}

export const rowGroupingFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as GroupingTable
    assignTableAPIs("rowGroupingFeature", table, {
      table_groupByColumn: {
        fn: (columnId: string, index?: number) =>
          grid.setGrouping((old) => moveGroupingColumn(old, columnId, index)),
      },
      table_getIsRowGrouping: {
        fn: () => (grid.atoms.grouping?.get().length ?? 0) > 0,
      },
    })
  },
  assignRowPrototype: (prototype, table) => {
    assignPrototypeAPIs("rowGroupingFeature", prototype, table, {
      row_getGroupChildCount: {
        fn: (row) => {
          const groupRow = row as unknown as GroupingRow
          return groupRow.groupingColumnId === undefined
            ? 0
            : countDataRows(groupRow)
        },
      },
    })
  },
}
