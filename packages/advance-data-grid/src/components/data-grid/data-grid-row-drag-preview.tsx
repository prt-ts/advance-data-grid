"use client"

import type { RowData } from "@tanstack/react-table"
import { GripVertical } from "lucide-react"

import type { GridRow } from "@/headless/features"
import { defaultCellContent } from "@/components/data-grid/data-grid-cell"
import { PreviewCell } from "@/components/data-grid/data-grid-column-drag-preview"
import { RowDragPreviewLayout } from "@/shared/row-drag-preview-layout"

/** Drag preview of a row: every cell in view at its width, laid out like the grid. */
export function DataGridRowDragPreview({ row }: { row: GridRow<RowData> }) {
  return (
    <RowDragPreviewLayout
      row={row}
      className="rounded-md bg-background text-sm text-foreground shadow-lg ring-1 ring-border"
      handle={(width, height) => (
        <div
          className="flex items-center justify-center bg-background text-muted-foreground"
          style={{ flex: "none", width, height }}
        >
          <GripVertical aria-hidden className="size-4" />
        </div>
      )}
      cell={(cell, height) => (
        <PreviewCell
          cell={cell}
          width={cell.column.getSize()}
          height={height}
          labelOffset={0}
          labelHeight={height}
        >
          {defaultCellContent(cell)}
        </PreviewCell>
      )}
    />
  )
}
