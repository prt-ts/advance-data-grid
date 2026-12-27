import type { RowData } from "@tanstack/react-table"

import type { GridRow } from "@/headless/features"

/** Which rows sit under which open row, by row index. */
export interface RowLevels {
  /** The open row above each row in the hierarchy; -1 for none. */
  parents: Int32Array
  /** The last row under each row; the row itself when none are shown. */
  ends: Int32Array
}

/** Reads the levels off the shown rows; a row not loaded yet counts as part of the open row before it. */
export function getRowLevels<TData extends RowData>(
  rows: readonly (GridRow<TData> | undefined)[]
): RowLevels {
  const parents = new Int32Array(rows.length).fill(-1)
  const ends = new Int32Array(rows.length)
  const open: number[] = []
  const close = (end: number) => {
    ends[open.pop()!] = end
  }
  for (let i = 0; i < rows.length; i++) {
    ends[i] = i
    const row = rows[i]
    if (row) {
      while (open.length && rows[open.at(-1)!]!.depth >= row.depth) close(i - 1)
      // its parent is pinned, or on another page
      if (
        open.length &&
        row.parentId !== undefined &&
        row.parentId !== rows[open.at(-1)!]!.id
      ) {
        while (open.length) close(i - 1)
      }
    }
    parents[i] = open.at(-1) ?? -1
    if (!row || i + 1 >= rows.length) continue
    const next = rows[i + 1]
    if (next ? next.depth > row.depth : row.getIsExpanded()) open.push(i)
  }
  while (open.length) close(rows.length - 1)
  return { parents, ends }
}

/** The open rows above the row at `index`, outermost first. */
export function getRowParents({ parents }: RowLevels, index: number) {
  const above: number[] = []
  for (let i = parents[index] ?? -1; i >= 0; i = parents[i]!) above.push(i)
  return above.reverse()
}
