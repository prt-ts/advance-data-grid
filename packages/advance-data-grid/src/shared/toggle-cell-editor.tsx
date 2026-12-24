import type {
  Cell,
  CellData,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"

import type {
  CellEditor,
  CellEditorProps,
} from "@/headless/cell-editing-feature"
import type { GridCell } from "@/headless/features"
import { columnLabel } from "@/shared/column-label"

const keepValue = () => {}

/** An in-place editor (checkbox, switch) in a cell that is not being edited. */
export function ToggleCellEditor<TData extends RowData>({
  cell,
  editor,
}: {
  cell: GridCell<TData>
  editor: CellEditor
}) {
  const Editor = editor.component
  const saveValue = (value: unknown) =>
    cell.table.saveCellValue(cell.row.id, cell.column.id, value)
  const props: CellEditorProps<TableFeatures, RowData> = {
    cell: cell as unknown as Cell<TableFeatures, RowData, CellData>,
    value: cell.getValue() as CellData,
    label: columnLabel(cell.column),
    // in-place toggles never take focus
    active: false,
    onValueChange: saveValue,
    save: (options = {}) => {
      if ("value" in options) saveValue(options.value)
    },
    cancel: keepValue,
  }
  return <Editor {...props} />
}
