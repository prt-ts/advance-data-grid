import type { RowData } from "@tanstack/react-table"

import type { GridHeader } from "@/headless/features"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { AnyDataGrid } from "@/components/data-grid/data-grid-context"
import type { ColumnWindow } from "@/components/data-grid/column-window"

export interface HeaderLevelItem {
  header: GridHeader<RowData>
  /** Display index of the header's first leaf column. */
  index: number
}

export interface HeaderLevel {
  start: HeaderLevelItem[]
  center: HeaderLevelItem[]
  end: HeaderLevelItem[]
  leadingGap: number
  trailingGap: number
}

function withIndexes(headers: GridHeader<RowData>[], offset: number) {
  const items: HeaderLevelItem[] = []
  let index = offset
  for (const header of headers) {
    items.push({ header, index })
    index += header.colSpan
  }
  return items
}

/** The headers of one upper header level, with the middle area clipped to the column window. */
export function getHeaderLevel(
  grid: AnyDataGrid,
  layout: DataGridVirtualizer<RowData>,
  window: ColumnWindow,
  level: number
): HeaderLevel {
  const { columns, startColumnCount, endColumnCount } = layout
  const centerWidth = layout.totalWidth - layout.startWidth - layout.endWidth
  const start = window.startCount
    ? withIndexes(grid.getStartHeaderGroups()[level]?.headers ?? [], 0)
    : []
  const end = window.endCount
    ? withIndexes(
        grid.getEndHeaderGroups()[level]?.headers ?? [],
        columns.length - endColumnCount
      )
    : []
  const center = withIndexes(
    grid.getCenterHeaderGroups()[level]?.headers ?? [],
    startColumnCount
  ).filter(
    ({ header, index }) =>
      index <= window.lastCenter &&
      index + header.colSpan - 1 >= window.firstCenter
  )
  const first = center[0]?.header
  const last = center.at(-1)?.header
  return {
    start,
    center,
    end,
    leadingGap: first ? first.getStart() : 0,
    trailingGap: last
      ? centerWidth - last.getStart() - last.getSize()
      : columns.length > 0 && layout.virtualColumns.length > 0
        ? centerWidth
        : 0,
  }
}
