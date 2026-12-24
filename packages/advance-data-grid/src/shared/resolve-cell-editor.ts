import type { RowData } from "@tanstack/react-table"

import type {
  CellEditor,
  GridCellEditor,
} from "@/headless/cell-editing-feature"
import type { GridColumn } from "@/headless/features"

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- built-in editors fit every row and value type
export type BuiltInCellEditor = GridCellEditor<any, any>

/** The column's Cell Editor: its own, a named one of the Grid or a built-in one, else the text editor. */
export function resolveCellEditorFrom<TData extends RowData>(
  builtIns: Record<string, BuiltInCellEditor>,
  column: GridColumn<TData>
): CellEditor | undefined {
  const editor = column.getCellEditor()
  if (editor === undefined) return undefined
  const resolved =
    typeof editor === "string"
      ? (column.table.options.cellEditors?.[editor] ??
        builtIns[editor] ??
        builtIns.text)
      : editor
  return resolved as unknown as CellEditor | undefined
}
