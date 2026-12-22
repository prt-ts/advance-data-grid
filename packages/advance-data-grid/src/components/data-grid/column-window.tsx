"use client"

import type { RowData } from "@tanstack/react-table"
import type { CSSProperties, ReactNode } from "react"

import type { GridColumn } from "@/headless/features"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"

export interface ColumnWindow {
  startCount: number
  endCount: number
  firstCenter: number
  lastCenter: number
  leadingGap: number
  trailingGap: number
}

export function getColumnWindow(
  layout: DataGridVirtualizer<RowData>
): ColumnWindow {
  const { startColumnCount, endColumnCount, columns } = layout
  const center = layout.virtualColumns.filter(
    (item) =>
      item.index >= startColumnCount &&
      item.index < columns.length - endColumnCount
  )
  const first = center[0]
  const last = center.at(-1)
  const centerWidth = layout.totalWidth - layout.startWidth - layout.endWidth
  const hasColumns = layout.virtualColumns.length > 0
  return {
    startCount: hasColumns ? startColumnCount : 0,
    endCount: hasColumns ? endColumnCount : 0,
    firstCenter: first?.index ?? 0,
    lastCenter: last?.index ?? -1,
    leadingGap: first ? first.start - layout.startWidth : 0,
    trailingGap:
      first && last
        ? layout.totalWidth - layout.endWidth - last.end
        : hasColumns
          ? centerWidth
          : 0,
  }
}

const gap = (key: string, width: number) =>
  width > 0 ? (
    <div key={key} aria-hidden style={{ flex: "none", width }} />
  ) : null

export function renderColumnWindow(
  window: ColumnWindow,
  columns: GridColumn<RowData>[],
  renderColumn: (column: GridColumn<RowData>, index: number) => ReactNode
): ReactNode[] {
  const nodes: ReactNode[] = []
  const at = (index: number) => {
    const column = columns[index]
    if (column) nodes.push(renderColumn(column, index))
  }
  for (let i = 0; i < window.startCount; i++) at(i)
  nodes.push(gap("leading-gap", window.leadingGap))
  for (let i = window.firstCenter; i <= window.lastCenter; i++) at(i)
  nodes.push(gap("trailing-gap", window.trailingGap))
  for (let i = columns.length - window.endCount; i < columns.length; i++) at(i)
  return nodes
}

export function renderColumnRanges(
  window: ColumnWindow,
  columnCount: number,
  renderRange: (first: number, last: number) => ReactNode[]
): ReactNode[] {
  return [
    ...renderRange(0, window.startCount - 1),
    gap("leading-gap", window.leadingGap),
    ...renderRange(window.firstCenter, window.lastCenter),
    gap("trailing-gap", window.trailingGap),
    ...renderRange(columnCount - window.endCount, columnCount - 1),
  ]
}

export function pinnedColumnStyle<TData extends RowData>(
  column: GridColumn<TData>
): CSSProperties | undefined {
  const pinned = column.getIsPinned()
  if (!pinned) return undefined
  return {
    position: "sticky",
    // above merged centre cells (1); pinned merged cells use 3
    zIndex: 2,
    ...(pinned === "start"
      ? { insetInlineStart: column.getStart("start") }
      : { insetInlineEnd: column.getAfter("end") }),
  }
}

export function pinnedColumnEdge<TData extends RowData>(
  column: GridColumn<TData>
) {
  const pinned = column.getIsPinned()
  if (pinned === "start" && column.getAfter("start") === 0) return "start"
  if (pinned === "end" && column.getStart("end") === 0) return "end"
  return undefined
}

export const pinnedEdgeClass =
  "data-[pinned-edge=start]:shadow-[inset_-1px_0_0_var(--color-border)] data-[pinned-edge=end]:shadow-[inset_1px_0_0_var(--color-border)] rtl:data-[pinned-edge=start]:shadow-[inset_1px_0_0_var(--color-border)] rtl:data-[pinned-edge=end]:shadow-[inset_-1px_0_0_var(--color-border)]"
