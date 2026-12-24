import type { RowData } from "@tanstack/react-table"

import type { GridColumn } from "@/headless/features"

export function columnLabel<TData extends RowData>(
  column: GridColumn<TData> | undefined
) {
  const header = column?.columnDef.header
  return typeof header === "string" ? header : (column?.id ?? "")
}
