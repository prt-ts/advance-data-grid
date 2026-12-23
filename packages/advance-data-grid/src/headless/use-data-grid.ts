import { useTable, type RowData } from "@tanstack/react-table"
import { use, useEffect, useState } from "react"

import {
  dataGridFeatures,
  type DataGridInstance,
  type DataGridOptions,
  type DataGridState,
} from "@/headless/features"
import { getDetailRowStateContext } from "@/headless/detail-row-state"
import {
  getInitialLayoutState,
  subscribeToLayoutChanges,
} from "@/headless/grid-layout-feature"

export function useDataGrid<TData extends RowData, TSelected = DataGridState>(
  options: DataGridOptions<TData>,
  selector?: (state: DataGridState) => TSelected
): DataGridInstance<TData, TSelected> {
  const treeData = Boolean(options.getSubRows ?? options.getDataPath)
  // a Grid inside a Detail Row picks up the state it had when the row last closed
  const detailRowState = use(getDetailRowStateContext())
  const [slot] = useState(() => detailRowState?.claim())
  const saved = slot === undefined ? undefined : detailRowState?.get(slot)
  const [layoutState] = useState(() =>
    getInitialLayoutState(dataGridFeatures, options)
  )
  const grid = useTable(
    {
      // First click sorts ascending for every data type.
      sortDescFirst: false,
      columnResizeMode: "onChange",
      columnResizeDirection: options.direction ?? "ltr",
      // Tree Data filtering keeps the ancestors of matching rows.
      filterFromLeafRows: treeData,
      ...options,
      initialState: { ...options.initialState, ...layoutState, ...saved },
      features: dataGridFeatures,
    },
    selector
  )
  useEffect(() => {
    if (!detailRowState || slot === undefined) return
    return () => detailRowState.set(slot, grid.store.state)
  }, [detailRowState, slot, grid])
  useEffect(() => subscribeToLayoutChanges(grid), [grid])
  return grid
}
