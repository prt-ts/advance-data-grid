import type { RowData } from "@tanstack/react-table"
import type { ReactNode } from "react"

import type {
  CellEditor,
  GridCellEditor,
} from "@/headless/cell-editing-feature"
import type { GridCell, GridColumn } from "@/headless/features"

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

/** The icon a cell shows for its popup editor: the column's own, else the editor's. */
export function getEditorIcon<TData extends RowData>(
  column: GridColumn<TData>,
  editor: Pick<CellEditor, "icon">
): ReactNode {
  const { editorIcon = editor.icon } = column.columnDef
  return editorIcon === false ? undefined : editorIcon
}

/** The icon of a cell that isn't being edited; only with `editorIcons="always"`. */
export function getIdleEditorIcon<TData extends RowData>(
  cell: GridCell<TData>,
  resolve: (column: GridColumn<TData>) => CellEditor | undefined
): ReactNode {
  if (cell.table.options.editorIcons !== "always") return undefined
  const editor = resolve(cell.column)
  return editor?.placement === "popup" && cell.getCanEdit()
    ? getEditorIcon(cell.column, editor)
    : undefined
}
