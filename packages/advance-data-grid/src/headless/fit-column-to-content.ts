import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"

export function measureColumnContent(grid: Element, columnId: string) {
  const parts = grid.querySelectorAll<HTMLElement>(
    `[data-column-id="${CSS.escape(columnId)}"]`
  )
  let width = 0
  for (const part of parts) {
    if (part.closest('[data-slot="data-grid"]') !== grid) continue
    const previous = part.style.width
    part.style.width = "max-content"
    width = Math.max(width, part.getBoundingClientRect().width)
    part.style.width = previous
  }
  return Math.ceil(width)
}

/** Sizes columns to their rendered content; columns not currently rendered keep their size. */
export function fitColumnsToContent<TData extends RowData>(
  grid: Element,
  columns: GridColumn<TData>[]
) {
  const sizes: Record<string, number> = {}
  for (const column of columns) {
    const width = measureColumnContent(grid, column.id)
    if (width === 0) continue
    const { minSize = 20, maxSize = Number.MAX_SAFE_INTEGER } = column.columnDef
    sizes[column.id] = Math.min(Math.max(width, minSize), maxSize)
  }
  const [first] = columns
  if (!first || Object.keys(sizes).length === 0) return
  first.table.setColumnSizing((previous) => ({ ...previous, ...sizes }))
}

export function fitColumnToContent<TData extends RowData>(
  grid: Element,
  column: GridColumn<TData>
) {
  fitColumnsToContent(grid, [column])
}
