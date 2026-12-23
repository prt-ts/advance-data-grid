import type { Column, RowData, TableFeatures } from "@tanstack/react-table"

type AnyColumn = Column<TableFeatures, RowData> & {
  getIsGrouped?: () => boolean
}

/** The column that shows expand buttons: the first one with data, so not the drag handles or checkboxes, that isn't grouped. */
export function getDefaultToggleColumn(
  columns: Column<TableFeatures, RowData>[]
) {
  return (
    columns.find(
      (column) => column.accessorFn && !(column as AnyColumn).getIsGrouped?.()
    ) ?? columns[0]
  )
}
