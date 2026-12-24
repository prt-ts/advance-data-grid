import {
  valueKey,
  type WranglerColumn,
  type WranglerColumnType,
  type WranglerTable,
} from "@/shared/wrangler/table"

export type WranglerChange = "added" | "removed" | "changed"

export interface WranglerDiffColumn {
  name: string
  type: WranglerColumnType
  change?: WranglerChange
  before?: WranglerColumn
  after?: WranglerColumn
}

/** Where a row sits in each table; -1 when it isn't there. */
export interface WranglerDiffRow {
  id: number
  before: number
  after: number
}

/** What an operation did, with removed columns and rows kept in their old places. */
export interface WranglerDiff {
  columns: WranglerDiffColumn[]
  rows: WranglerDiffRow[]
  addedRows: number
  removedRows: number
  /** True when the rows were replaced by new ones, e.g. groups. */
  replaced: boolean
}

export const sameValue = (a: unknown, b: unknown) =>
  Object.is(valueKey(a), valueKey(b))

function mergeRows(
  before: WranglerTable,
  after: WranglerTable
): WranglerDiffRow[] {
  const afterIndex = new Map(after.rowIds.map((id, index) => [id, index]))
  const beforeIndex = new Map(before.rowIds.map((id, index) => [id, index]))
  const removed = before.rowIds.flatMap((id, index) =>
    afterIndex.has(id) ? [] : [{ id, before: index, after: -1 }]
  )
  const rows = after.rowIds.map((id, index) => ({
    id,
    before: beforeIndex.get(id) ?? -1,
    after: index,
  }))
  if (!removed.length) return rows
  const kept = rows.filter((row) => row.before >= 0)
  const inOrder = kept.every(
    (row, index) => index === 0 || kept[index - 1]!.before < row.before
  )
  if (!inOrder) return [...rows, ...removed]
  const merged: WranglerDiffRow[] = []
  let next = 0
  for (const row of rows) {
    while (
      row.before >= 0 &&
      removed[next] &&
      removed[next]!.before < row.before
    ) {
      merged.push(removed[next++]!)
    }
    merged.push(row)
  }
  return [...merged, ...removed.slice(next)]
}

export function diffWranglerTables(
  before: WranglerTable,
  after: WranglerTable
): WranglerDiff {
  if (before.rowSet !== after.rowSet) {
    return {
      columns: after.columns.map((column) => ({
        name: column.name,
        type: column.type,
        change: "added",
        after: column,
      })),
      rows: after.rowIds.map((id, index) => ({ id, before: -1, after: index })),
      addedRows: 0,
      removedRows: 0,
      replaced: true,
    }
  }
  const rows = mergeRows(before, after)
  const beforeByName = new Map(before.columns.map((item) => [item.name, item]))
  const afterNames = new Set(after.columns.map((item) => item.name))
  const columns = after.columns.map((column): WranglerDiffColumn => {
    const old = beforeByName.get(column.name)
    const shared = { name: column.name, type: column.type, after: column }
    if (!old) return { ...shared, change: "added" }
    const changed =
      old.values !== column.values &&
      (old.type !== column.type ||
        rows.some(
          (row) =>
            row.before >= 0 &&
            row.after >= 0 &&
            !sameValue(old.values[row.before], column.values[row.after])
        ))
    return { ...shared, before: old, change: changed ? "changed" : undefined }
  })
  before.columns.forEach((column, index) => {
    if (afterNames.has(column.name)) return
    const previous = before.columns[index - 1]?.name
    const at = columns.findIndex((item) => item.name === previous)
    columns.splice(at + 1, 0, {
      name: column.name,
      type: column.type,
      change: "removed",
      before: column,
    })
  })
  return {
    columns,
    rows,
    addedRows: rows.filter((row) => row.before < 0).length,
    removedRows: rows.filter((row) => row.after < 0).length,
    replaced: false,
  }
}
