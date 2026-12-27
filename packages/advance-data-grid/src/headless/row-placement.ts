import type { RowData } from "@tanstack/react-table"

import type { GridRow } from "@/headless/features"
import type {
  DataGridVirtualizer,
  PinnedRowsLayout,
} from "@/headless/use-data-grid-virtualizer"

/** Where one row is drawn, and its place among all rows. */
export interface RowPlacement {
  /** The row's index in its area: top, centre or bottom. */
  index: number
  ariaRowIndex: number
  /** Offset in its area, or in the scrolled content for centre rows. */
  start: number
  /** The row's height with its open Detail Row; the last measurement when rows are measured. */
  size: number
  /** The row's height without its Detail Row. */
  rowHeight: number
  minHeight: number
  /** Set when rows are measured from content. */
  measureElement: ((node: Element | null) => void) | undefined
  isFirstRendered: boolean
  /** The row's position in the merged cells index: top, then centre, then bottom rows; -1 for none. */
  spanRowIndex: number
  /** Height of `count` rows starting at row `index` of the area. */
  getRowsHeight: (index: number, count: number) => number
  stickyTop: number
  /** Set for the editing row that stays in view: its distance from the bottom of the visible area. */
  stickyBottom?: number
  /** Set for a row that can have rows under it: the height it can stay in view for. */
  groupHeight?: number
  /** Where that row stops at the top while its rows scroll; undefined when it scrolls away. */
  groupTop?: number
  groupLevel?: number
}

export interface PlacedRow<TData extends RowData = RowData> {
  key: string | number | bigint
  /** Undefined while a Loading Skeleton or a row not loaded yet takes the place. */
  row: GridRow<TData> | undefined
  placement: RowPlacement
}

export interface PlacedRows<TData extends RowData = RowData> {
  top: PlacedRow<TData>[]
  center: PlacedRow<TData>[]
  bottom: PlacedRow<TData>[]
  grandTotal: RowPlacement | undefined
  /** The centre row that stays in view while its cells are edited. */
  sticky: RowPlacement | undefined
  /** `aria-rowindex` of the centre row at `index`. */
  getAriaRowIndex: (index: number) => number
}

/** Places the rendered rows of a laid-out Grid. */
export function placeRows<TData extends RowData>(
  layout: DataGridVirtualizer<TData>
): PlacedRows<TData> {
  const { headerRowCount, topRows, rows, bottomRows, grandTotal } = layout
  const minHeight = layout.estimatedRowHeight
  const centerStart =
    headerRowCount + topRows.length + (grandTotal?.position === "top" ? 1 : 0)
  const bottomStart = centerStart + rows.length + layout.detailRowCount
  const getAriaRowIndex = (index: number) =>
    centerStart + index + layout.getDetailRowsBefore(index) + 1

  const pinned = (
    pinnedRows: GridRow<TData>[],
    area: PinnedRowsLayout,
    firstAriaIndex: number,
    firstSpanIndex: number
  ) =>
    pinnedRows.map((row, index): PlacedRow<TData> => {
      const size = area.sizes[index] ?? 0
      return {
        key: row.id,
        row,
        placement: {
          index,
          ariaRowIndex: firstAriaIndex + index + 1,
          start: area.starts[index] ?? 0,
          size,
          rowHeight: size,
          minHeight,
          measureElement: area.measureElement,
          isFirstRendered: false,
          spanRowIndex: firstSpanIndex + index,
          getRowsHeight: area.getRowsHeight,
          stickyTop: layout.headerBlockHeight,
        },
      }
    })

  const firstIndex = layout.virtualRows[0]?.index
  let sticky: RowPlacement | undefined
  const center = layout.virtualRows.map((item): PlacedRow<TData> => {
    const { index, start, size } = item
    const row = layout.loading ? undefined : rows[index]
    const isSticky = row !== undefined && row.id === layout.stickyRowId
    const group = layout.getGroupPlace(index)
    const placement: RowPlacement = {
      index,
      ariaRowIndex: getAriaRowIndex(index),
      start,
      size,
      rowHeight: row?.getIsDetailRowOpen() ? layout.getRowHeight(index) : size,
      minHeight,
      measureElement: layout.measureRows
        ? layout.rowVirtualizer.measureElement
        : undefined,
      isFirstRendered: index === firstIndex,
      spanRowIndex: topRows.length + index,
      getRowsHeight: layout.getRowsHeight,
      stickyTop: isSticky ? layout.getCoveredTop(index) : layout.insets.top,
      stickyBottom: isSticky ? layout.insets.bottom : undefined,
      groupHeight: group?.height,
      groupTop: group?.stickyTop,
      groupLevel: group?.level,
    }
    if (isSticky) sticky = placement
    return { key: row?.id ?? item.key, row, placement }
  })

  return {
    top: pinned(topRows, layout.topLayout, headerRowCount, 0),
    center,
    bottom: pinned(
      bottomRows,
      layout.bottomLayout,
      bottomStart,
      topRows.length + rows.length
    ),
    grandTotal: grandTotal
      ? {
          index: 0,
          ariaRowIndex:
            grandTotal.position === "top"
              ? centerStart
              : bottomStart + bottomRows.length + 1,
          start: grandTotal.start,
          size: grandTotal.size,
          rowHeight: grandTotal.size,
          minHeight: grandTotal.size,
          measureElement: undefined,
          isFirstRendered: false,
          spanRowIndex: -1,
          getRowsHeight: () => grandTotal.size,
          stickyTop: layout.headerBlockHeight,
        }
      : undefined,
    sticky,
    getAriaRowIndex,
  }
}
