import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"
import { longTextCellEditor } from "@/fluent/data-grid-popup-editors"
import {
  resolveCellEditorFrom,
  type BuiltInCellEditor,
} from "@/shared/resolve-cell-editor"

/** Cell Editors a column or data type can name in `cellEditor`. */
export const builtInCellEditors: Record<string, BuiltInCellEditor> = {
  longText: longTextCellEditor,
}

export const resolveCellEditor = <TData extends RowData>(
  column: GridColumn<TData>
) => resolveCellEditorFrom(builtInCellEditors, column)
