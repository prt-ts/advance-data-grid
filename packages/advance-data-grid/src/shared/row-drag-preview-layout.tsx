"use client"

import { useDndContext } from "@dnd-kit/core"
import type { RowData } from "@tanstack/react-table"
import { Fragment, useState, type ReactNode } from "react"

import type { GridCell, GridColumn, GridRow } from "@/headless/features"
import { useGridContext, useLayoutContext } from "@/shared/data-grid-context"
import { getColumnWindow } from "@/shared/column-window"
import { rowDragColumnId } from "@/shared/control-columns"
import { inert } from "@/lib/inert"

export interface RowDragPreviewLayoutProps {
  row: GridRow<RowData>
  className: string
  /** The drag handle's cell. */
  handle: (width: number, height: number) => ReactNode
  cell: (cell: GridCell<RowData>, height: number) => ReactNode
}

/** Drag preview of a row: every cell in view at its width, laid out like the grid. */
export function RowDragPreviewLayout({
  row,
  className,
  handle,
  cell: renderCell,
}: RowDragPreviewLayoutProps) {
  const grid = useGridContext("DataGridRowDragPreview")
  const layout = useLayoutContext("DataGridRowDragPreview")
  const { activeNode } = useDndContext()
  // measured once at pick-up: the preview hangs off the handle the overlay follows
  const [frame] = useState(() => {
    const element = layout.rowVirtualizer.scrollElement
    const handle = activeNode?.getBoundingClientRect()
    const rowRect = activeNode
      ?.closest('[data-slot="data-grid-row"]')
      ?.getBoundingClientRect()
    const view = element?.getBoundingClientRect()
    const width = Math.min(
      element?.clientWidth ?? layout.totalWidth,
      layout.totalWidth
    )
    return {
      left:
        view && handle
          ? view.left + (element?.clientLeft ?? 0) - handle.left
          : 0,
      top: rowRect && handle ? rowRect.top - handle.top : 0,
      height: rowRect?.height ?? layout.getRowHeight(0),
      width,
      scrollLeft: Math.abs(element?.scrollLeft ?? 0),
    }
  })
  const cells = row.getAllCellsByColumnId()
  const window = getColumnWindow(layout)
  const { columns } = layout
  const cell = (column: GridColumn<RowData>) => {
    const item = cells[column.id]
    if (!item) return null
    return (
      <Fragment key={column.id}>
        {column.id === rowDragColumnId
          ? handle(column.getSize(), frame.height)
          : renderCell(item, frame.height)}
      </Fragment>
    )
  }
  const range = (first: number, last: number) => {
    const nodes: ReactNode[] = []
    for (let i = first; i <= last; i++) {
      const column = columns[i]
      if (column) nodes.push(cell(column))
    }
    return nodes
  }
  const firstCenter = columns[window.firstCenter]
  const centerWidth = Math.max(
    0,
    frame.width - layout.startWidth - layout.endWidth
  )

  return (
    <div
      aria-hidden
      inert={inert}
      dir={grid.getDirection()}
      data-slot="data-grid-drag-preview"
      className={className}
      style={{
        display: "flex",
        overflow: "hidden",
        position: "absolute",
        left: frame.left,
        top: frame.top,
        width: frame.width,
        height: frame.height,
      }}
    >
      {range(0, window.startCount - 1)}
      <div
        style={{
          position: "relative",
          flex: "none",
          width: centerWidth,
          height: frame.height,
          overflow: "hidden",
        }}
      >
        {firstCenter && window.lastCenter >= window.firstCenter ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              insetInlineStart:
                firstCenter.getStart("center") - frame.scrollLeft,
              display: "flex",
            }}
          >
            {range(window.firstCenter, window.lastCenter)}
          </div>
        ) : null}
      </div>
      {range(columns.length - window.endCount, columns.length - 1)}
    </div>
  )
}
