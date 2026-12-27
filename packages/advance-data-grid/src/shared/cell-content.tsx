import { flexRender, type RowData } from "@tanstack/react-table"
import type { ReactNode } from "react"

import type { GridCell, GridRow } from "@/headless/features"
import { getShownCell } from "@/headless/group-tree-feature"

/** Draws the Grid's own parts of a cell's content. */
export interface CellContentParts {
  /** Indents `children` by the row's depth, after a button that expands the row. */
  expander: (
    row: GridRow<RowData>,
    children: ReactNode,
    options?: { indent: number }
  ) => ReactNode
  groupCount: (count: string) => ReactNode
}

/** What a cell shows without custom children: the column's `cell` (or `aggregatedCell`) plus group and tree expanders. */
export function renderCellContent<TData extends RowData>(
  parts: CellContentParts,
  cell: GridCell<TData>,
  content?: ReactNode
): ReactNode {
  const shown = getShownCell(cell)
  content ??= flexRender(shown.column.columnDef.cell, shown.getContext())
  const row = cell.row as unknown as GridRow<RowData>
  if (cell.getIsGrouped()) {
    const count = cell.row.getGroupChildCount()
    return parts.expander(
      row,
      <>
        {content}
        {count > 0 ? (
          <>
            {" "}
            {parts.groupCount(
              `(${new Intl.NumberFormat(cell.table.getLocale()).format(count)})`
            )}
          </>
        ) : null}
      </>,
      // a tree indents by level; grouped columns already step to the side
      cell.getIsTreeCell() ? undefined : { indent: 0 }
    )
  }
  if (cell.getIsAggregated()) {
    return flexRender(cell.column.columnDef.aggregatedCell, cell.getContext())
  }
  if (cell.getIsPlaceholder() || cell.row.getIsGrouped()) return null
  if (cell.getIsTreeCell() || cell.getIsDetailToggleCell()) {
    return parts.expander(row, content)
  }
  return content
}
