import type { RowData } from "@tanstack/react-table"

import type { GridCell } from "@/headless/features"

type Toggle = (value: unknown) => unknown

/** What the built-in in-place editors do to a value. */
export const builtInToggles: Record<"checkbox" | "switch", Toggle> = {
  checkbox: (value) => !value,
  switch: (value) => !value,
}

/** How the cell's in-place editor (checkbox, switch) changes its value; undefined when the cell has none or can't be edited. */
export function getCellToggle<TData extends RowData>(
  cell: GridCell<TData>
): Toggle | undefined {
  const editor = cell.column.getCellEditor()
  if (editor === undefined) return undefined
  const custom =
    typeof editor === "string"
      ? cell.table.options.cellEditors?.[editor]
      : editor
  const toggle = (
    custom
      ? custom.toggle
      : (builtInToggles as Record<string, Toggle>)[editor as string]
  ) as Toggle | undefined
  return toggle && cell.getCanEdit() ? toggle : undefined
}

/** Space on an in-place editor's cell; false when the cell has none. */
export function toggleCellValue<TData extends RowData>(cell: GridCell<TData>) {
  const toggle = getCellToggle(cell)
  if (!toggle) return false
  cell.table.saveCellValue(cell.row.id, cell.column.id, toggle(cell.getValue()))
  return true
}
