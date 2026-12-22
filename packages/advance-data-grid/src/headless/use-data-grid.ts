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
  const treeData = Boolean(options.getSubRows ?? options.getDataPath)
  return useTable(
    {
      // First click sorts ascending for every data type.
      sortDescFirst: false,
      columnResizeMode: "onChange",
      columnResizeDirection: options.direction ?? "ltr",
      // Tree Data filtering keeps the ancestors of matching rows.
      filterFromLeafRows: treeData,
      ...options,
      features: dataGridFeatures,
    },
    selector
  )
}
