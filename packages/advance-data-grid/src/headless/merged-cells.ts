import type { CellSpanIndex, RowData } from "@tanstack/react-table"

import type {
  DataGridFeatures,
  GridCell,
  GridColumn,
  GridRow,
} from "@/headless/features"

export type GridCellSpanIndex<TData extends RowData> = CellSpanIndex<
  DataGridFeatures,
  TData
>

/** One rendered position in a row: a cell (maybe merged) or a gap a merged cell above covers. */
export type RowCellSlot<TData extends RowData> =
  | {
      kind: "cell"
      /** The merged cell's anchor cell, which carries the content. */
      cell: GridCell<TData>
      columnIndex: number
      /** Rows the cell covers from this row down. */
      rowSpan: number
      /** Columns the cell covers from this column on. */
      colSpan: number
    }
  | { kind: "covered"; columnIndex: number }

export interface RowCellSlotsOptions<TData extends RowData> {
  row: GridRow<TData>
  rowIndex: number
  columns: GridColumn<TData>[]
  /** First and last rendered column of one contiguous range (a pinned area or the centre window). */
  firstColumn: number
  lastColumn: number
  /** The first rendered row draws merges whose anchor row is scrolled away. */
  isFirstRenderedRow: boolean
  spanIndex: GridCellSpanIndex<TData>
}

function spanPosition<TData extends RowData>(
  index: GridCellSpanIndex<TData>,
  row: GridRow<TData>,
  rowIndex: number
) {
  return index.rows[rowIndex] === row ? rowIndex : index.rows.indexOf(row)
}

const anchorCache = new WeakMap<Int32Array, Int32Array>()

function runAnchors(rowSpans: Int32Array) {
  let anchors = anchorCache.get(rowSpans)
  if (!anchors) {
    anchors = new Int32Array(rowSpans.length)
    for (let r = 0; r < rowSpans.length; r++) {
      anchors[r] = rowSpans[r] === 0 && r > 0 ? (anchors[r - 1] ?? r) : r
    }
    anchorCache.set(rowSpans, anchors)
  }
  return anchors
}

export function getRowCellSlots<TData extends RowData>({
  row,
  rowIndex,
  columns,
  firstColumn,
  lastColumn,
  isFirstRenderedRow,
  spanIndex,
}: RowCellSlotsOptions<TData>): RowCellSlot<TData>[] {
  const slots: RowCellSlot<TData>[] = []
  const cells = row.getAllCellsByColumnId()
  const position = spanPosition(spanIndex, row, rowIndex)
  const colSpans = position < 0 ? undefined : spanIndex.colSpans[position]
  const hasSpans =
    position >= 0 &&
    (colSpans !== undefined || Object.keys(spanIndex.rowSpans).length > 0)

  for (let c = firstColumn; c <= lastColumn;) {
    const column = columns[c]
    if (!column) break
    const cell = cells[column.id] as GridCell<TData> | undefined
    if (!hasSpans) {
      if (cell) {
        slots.push({
          kind: "cell",
          cell,
          columnIndex: c,
          rowSpan: 1,
          colSpan: 1,
        })
      }
      c++
      continue
    }

    // colSpans are in the span index's column order; only trust them where it matches ours
    const ownColSpans =
      colSpans && spanIndex.columnIndexes[column.id] === c
        ? colSpans
        : undefined
    let anchorColumn = c
    if (ownColSpans) {
      while (anchorColumn > 0 && ownColSpans[anchorColumn] === 0) anchorColumn--
    }
    const colEnd =
      anchorColumn + Math.max(ownColSpans?.[anchorColumn] ?? 1, 1) - 1

    const anchorColumnId = columns[anchorColumn]?.id ?? column.id
    const rowSpans = spanIndex.rowSpans[anchorColumnId]
    const anchorRow = rowSpans
      ? (runAnchors(rowSpans)[position] ?? position)
      : position
    const rowEnd = anchorRow + Math.max(rowSpans?.[anchorRow] ?? 1, 1) - 1

    const draws =
      (anchorRow === position || isFirstRenderedRow) &&
      (anchorColumn === c || c === firstColumn)
    if (!draws) {
      slots.push({ kind: "covered", columnIndex: c })
      c++
      continue
    }

    const anchor = spanIndex.rows[anchorRow]?.getAllCellsByColumnId()[
      anchorColumnId
    ] as GridCell<TData> | undefined
    const colSpan = Math.min(colEnd, lastColumn) - c + 1
    if (anchor) {
      slots.push({
        kind: "cell",
        cell: anchor,
        columnIndex: c,
        rowSpan: rowEnd - position + 1,
        colSpan,
      })
    }
    c += colSpan
  }
  return slots
}
