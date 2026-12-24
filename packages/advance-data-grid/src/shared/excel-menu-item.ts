import type { RowData } from "@tanstack/react-table"

import type { DataGridInstance } from "@/headless/features"
import type { CellMenuItem } from "@/headless/cell-menu-feature"
import type { DataGridExcelExport } from "@/shared/export-menu"

/** The cell menu's items with the Excel download after the CSV one. */
export function withExcelMenuItem<TData extends RowData>(
  items: CellMenuItem[],
  table: DataGridInstance<TData>,
  excelExport: DataGridExcelExport<TData>
) {
  const next = [...items]
  const at = next.findIndex((item) => item.id === "exportCsv")
  next.splice(at < 0 ? next.length : at + 1, 0, {
    id: "exportExcel",
    label: table.getText().excelExportHeading,
    group: "export",
    onSelect: () => excelExport(table, { rows: "visible" }),
  })
  return next
}
