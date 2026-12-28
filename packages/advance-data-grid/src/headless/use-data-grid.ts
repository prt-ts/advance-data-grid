import { useTable, type RowData, type Updater } from "@tanstack/react-table"
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react"

import {
  resolveDataGridFeatures,
  type DataGridInstance,
  type DataGridOptions,
  type DataGridState,
} from "@/headless/features"
import { getDetailRowStateContext } from "@/headless/detail-row-state"
import type { EditDraftState } from "@/headless/edit-draft-feature"
import { applyEditDraftToRows, rebaseSavedEdits } from "@/headless/edited-rows"
import { emptyEditDraft } from "@/headless/grid-edits"
import {
  addRowNumberColumn,
  getInheritedLookContext,
  withPropertyOptions,
  type DataGridProperties,
} from "@/headless/grid-properties-feature"
import {
  isRowNavigation,
  withRowNavigation,
} from "@/headless/row-navigation-feature"
import {
  getInitialLayoutState,
  subscribeToLayoutChanges,
} from "@/headless/grid-layout-feature"

const noRows: never[] = []
const noSubscription = () => () => {}
const noVersion = () => 0

export function useDataGrid<TData extends RowData, TSelected = DataGridState>(
  hostOptions: DataGridOptions<TData>,
  selector?: (state: DataGridState) => TSelected
): DataGridInstance<TData, TSelected> {
  // a Grid inside a Detail Row picks up the state it had when the row last closed
  const detailRowState = useContext(getDetailRowStateContext())
  const [slot] = useState(() => detailRowState?.claim())
  const saved = slot === undefined ? undefined : detailRowState?.get(slot)
  // the feature set is fixed when the table is built
  const [features] = useState(() =>
    resolveDataGridFeatures(hostOptions.features)
  )
  const [layoutState] = useState(() =>
    getInitialLayoutState(features, hostOptions)
  )
  // the hook owns the properties (unless the host controls them) as they replace options
  const [ownProperties, setOwnProperties] = useState<DataGridProperties>(
    () =>
      saved?.properties ??
      (layoutState.properties as DataGridProperties | undefined) ??
      hostOptions.initialState?.properties ??
      {}
  )
  const inherited = useContext(getInheritedLookContext())
  const propertiesControlled = hostOptions.state?.properties !== undefined
  const properties = hostOptions.state?.properties ?? ownProperties
  const rowNumbers = properties.rowNumbers ?? hostOptions.rowNumbers
  const columns = useMemo(
    () =>
      rowNumbers
        ? addRowNumberColumn(hostOptions.columns)
        : hostOptions.columns,
    [rowNumbers, hostOptions.columns]
  )
  const options = {
    ...withRowNavigation(
      withPropertyOptions(hostOptions, { ...inherited, ...properties })
    ),
    columns,
  }
  const treeData = Boolean(options.getSubRows ?? options.getDataPath)
  const server = options.dataSource !== undefined
  const clientPaging = options.enablePagination === true && !server
  // the hook owns the Draft (unless the host controls it) so `data` can show it
  const [ownDraft, setOwnDraft] = useState<EditDraftState>(
    () => saved?.editDraft ?? options.initialState?.editDraft ?? emptyEditDraft
  )
  const draftControlled = options.state?.editDraft !== undefined
  const draft = options.state?.editDraft ?? ownDraft
  const { getRowId } = options
  // a cell the host changed in a new `data` array drops its saved edit
  const [draftBase, setDraftBase] = useState(options.data)
  if (draftBase !== options.data) {
    setDraftBase(options.data)
    if (!draftControlled && Object.keys(ownDraft.saved).length) {
      const saved = rebaseSavedEdits(
        ownDraft.saved,
        draftBase ?? noRows,
        options.data ?? noRows,
        options.columns,
        getRowId && ((row, index) => getRowId(row, index))
      )
      if (saved !== ownDraft.saved) setOwnDraft((prev) => ({ ...prev, saved }))
    }
  }
  const data = useMemo(
    () =>
      applyEditDraftToRows(
        options.data ?? noRows,
        draft,
        getRowId && ((row, index) => getRowId(row, index))
      ),
    // getRowId is usually an inline function
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options.data, draft]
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
      // a page holds whole groups and tree branches
      ...(clientPaging && { paginateExpandedRows: false }),
      ...(!draftControlled && { onEditDraftChange: setOwnDraft }),
      ...options,
      ...(!propertiesControlled && {
        onPropertiesChange: (updater: Updater<DataGridProperties>) => {
          setOwnProperties(updater)
          options.onPropertiesChange?.(updater)
        },
      }),
      state: { ...options.state, editDraft: draft, properties },
      data,
      initialState: {
        ...((options.serverPaging || !server) && {
          pagination: { pageIndex: 0, pageSize: 100 },
        }),
        ...options.initialState,
        ...layoutState,
        ...saved,
        // what a reset goes back to: not the choices a layout brought
        properties: options.initialState?.properties ?? {},
      },
      features,
    },
    selector
  )
  // optional calls: a consumer's `features` may leave a capability out
  useSyncExternalStore(
    grid.subscribeServerRows ?? noSubscription,
    grid.getServerRowsVersion ?? noVersion,
    grid.getServerRowsVersion ?? noVersion
  )
  useSyncExternalStore(
    grid.subscribeViews ?? noSubscription,
    grid.getViewsVersion ?? noVersion,
    grid.getViewsVersion ?? noVersion
  )
  useSyncExternalStore(
    grid.subscribeRememberedState ?? noSubscription,
    grid.getRememberedStateVersion ?? noVersion,
    grid.getRememberedStateVersion ?? noVersion
  )
  // rows aren't edited: drop what was open when the host turned row navigation on
  const byRow = isRowNavigation({ options })
  const [stopEditing] = useState(() => () => {
    if (grid.atoms.editingRow?.get()) grid.cancelRowEdit?.()
    if (grid.atoms.editingCell?.get()) grid.cancelEdit?.()
  })
  useLayoutEffect(() => {
    if (byRow) stopEditing()
  }, [byRow, stopEditing])
  // before the first paint, so coming back shows no other state first
  const [openRememberedState] = useState(() => grid.openRememberedState)
  useLayoutEffect(() => openRememberedState?.(), [openRememberedState])
  const waitingForState = grid.getIsWaitingForState?.() ?? false
  const restoringState = grid.getIsRestoringState?.() ?? false
  // `grid` is a new object after each change; the load must outlive that
  const [openViews] = useState(() => grid.openViews)
  useEffect(() => openViews?.(), [openViews])
  const waitingForViews = grid.getIsWaitingForViews?.() ?? false
  useEffect(() => {
    // the body, which asks for rows, isn't on screen yet
    if (waitingForViews && !waitingForState && server) {
      grid.loadServerRows?.(0, 1)
    }
  }, [grid, waitingForViews, waitingForState, server])
  useEffect(() => {
    // the rows of a restored page may not be here yet
    if (waitingForState || restoringState) return
    // `pagination` follows the page shown: after a new sort or filter, or when there are fewer pages
    const pageIndex = grid.getIsServerPaging?.()
      ? grid.getServerPageIndex()
      : grid.getIsClientPaging?.()
        ? grid.getClientPageIndex()
        : undefined
    if (pageIndex === undefined) return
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
