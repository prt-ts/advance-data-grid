import { useTable, type RowData } from "@tanstack/react-table"
import { use, useEffect, useState, useSyncExternalStore } from "react"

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

const noRows: never[] = []

export function useDataGrid<TData extends RowData, TSelected = DataGridState>(
  options: DataGridOptions<TData>,
  selector?: (state: DataGridState) => TSelected
): DataGridInstance<TData, TSelected> {
  const treeData = Boolean(options.getSubRows ?? options.getDataPath)
  const server = options.dataSource !== undefined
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
      // a Data Source sorts, filters and groups on the server
      manualSorting: server,
      manualFiltering: server,
      manualGrouping: server,
      manualPagination: server,
      ...options,
      data: options.data ?? noRows,
      initialState: {
        ...(options.serverPaging && {
          pagination: { pageIndex: 0, pageSize: 100 },
        }),
        ...options.initialState,
        ...layoutState,
        ...saved,
      },
      features: dataGridFeatures,
    },
    selector
  )
  useSyncExternalStore(
    grid.subscribeServerRows,
    grid.getServerRowsVersion,
    grid.getServerRowsVersion
  )
  useEffect(() => {
    // after a new sort or filter, `pagination` follows the page shown
    if (!grid.getIsServerPaging()) return
    const pageIndex = grid.getServerPageIndex()
    if (grid.atoms.pagination.get().pageIndex !== pageIndex) {
      grid.setPageIndex(pageIndex)
    }
  })
  useEffect(() => {
    if (!detailRowState || slot === undefined) return
    return () => detailRowState.set(slot, grid.store.state)
  }, [detailRowState, slot, grid])
  useEffect(() => subscribeToLayoutChanges(grid), [grid])
  return grid
}
