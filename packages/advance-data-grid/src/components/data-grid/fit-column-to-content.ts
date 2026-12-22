import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"

export function measureColumnContent(grid: Element, columnId: string) {
  const parts = grid.querySelectorAll<HTMLElement>(
    `[data-column-id="${CSS.escape(columnId)}"]`
  )
  let width = 0
  for (const part of parts) {
    if (part.closest('[role="grid"]') !== grid) continue
    const previous = part.style.width
    part.style.width = "max-content"
    width = Math.max(width, part.getBoundingClientRect().width)
    part.style.width = previous
  }
  return Math.ceil(width)
}

export function fitColumnToContent<TData extends RowData>(
  grid: Element,
  column: GridColumn<TData>
) {
  const width = measureColumnContent(grid, column.id)
  if (width === 0) return
  const { minSize = 20, maxSize = Number.MAX_SAFE_INTEGER } = column.columnDef
  const size = Math.min(Math.max(width, minSize), maxSize)
  column.table.setColumnSizing((sizes) => ({ ...sizes, [column.id]: size }))
}
