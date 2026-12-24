"use client"

import { flexRender } from "@tanstack/react-table"

import { DataGridColumnDragPreview } from "@/components/data-grid/data-grid-column-drag-preview"
import { DataGridRowDragPreview } from "@/components/data-grid/data-grid-row-drag-preview"
import type { DragPreview } from "@/shared/data-grid-dnd"

export function DataGridDragPreview({ preview }: { preview: DragPreview }) {
  if (preview.kind === "row") {
    return <DataGridRowDragPreview row={preview.row} />
  }
  const { header } = preview
  if (preview.kind === "columns") {
    return (
      <DataGridColumnDragPreview
        grid={preview.grid}
        layout={preview.layout}
        header={header}
        columns={preview.columns}
      />
    )
  }
  return (
    <div
      aria-hidden
      data-slot="data-grid-drag-preview"
      className="flex h-full items-center rounded-md border border-border bg-muted px-3 text-sm font-medium text-foreground shadow-md"
    >
      {flexRender(header.column.columnDef.header, header.getContext())}
    </div>
  )
}
