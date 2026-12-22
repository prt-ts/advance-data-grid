import { useTable, type RowData } from "@tanstack/react-table"

import {
  dataGridFeatures,
  type DataGridInstance,
  type DataGridOptions,
  type DataGridState,
} from "@/headless/features"

export function useDataGrid<TData extends RowData, TSelected = DataGridState>(
  options: DataGridOptions<TData>,
  selector?: (state: DataGridState) => TSelected
): DataGridInstance<TData, TSelected> {
  return useTable(
    {
      // First click sorts ascending for every data type.
      sortDescFirst: false,
      columnResizeMode: "onChange",
      ...options,
      features: dataGridFeatures,
    },
    selector
  )
}
