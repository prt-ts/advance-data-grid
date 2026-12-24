"use client"

import { useDndContext } from "@dnd-kit/core"
import type { RowData } from "@tanstack/react-table"
import { GripVertical } from "lucide-react"
import { useState, type ReactNode } from "react"

import type { GridColumn, GridRow } from "@/headless/features"
import {
  useGridContext,
  useLayoutContext,
} from "@/components/data-grid/data-grid-context"
import { defaultCellContent } from "@/components/data-grid/data-grid-cell"
import { PreviewCell } from "@/components/data-grid/data-grid-column-drag-preview"
import { getColumnWindow } from "@/components/data-grid/column-window"
import { rowDragColumnId } from "@/components/data-grid/data-grid-row-drag"
import { inert } from "@/lib/inert"

/** Drag preview of a row: every cell in view at its width, laid out like the grid. */
export function DataGridRowDragPreview({ row }: { row: GridRow<RowData> }) {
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
    return column.id === rowDragColumnId ? (
      <div
        key={column.id}
        className="flex items-center justify-center bg-background text-muted-foreground"
        style={{ flex: "none", width: column.getSize(), height: frame.height }}
      >
        <GripVertical aria-hidden className="size-4" />
      </div>
    ) : (
      <PreviewCell
        key={column.id}
        cell={item}
        width={column.getSize()}
        height={frame.height}
        labelOffset={0}
        labelHeight={frame.height}
      >
        {defaultCellContent(item)}
      </PreviewCell>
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
      className="flex overflow-hidden rounded-md bg-background text-sm text-foreground shadow-lg ring-1 ring-border"
      style={{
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
