import {
  assignTableAPIs,
  createPaginatedRowModel,
  type PaginationState,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { getCurrentFilters } from "@/headless/current-filters"

export interface TableOptions_ClientPaging {
  /** Shows the rows of a Client Row Model in numbered pages (stock `pagination` state). Only the view is paged: selection, find, totals and exports cover every page. A Data Source pages with `serverPaging`. */
  enablePagination?: boolean
}

export interface Table_ClientPaging {
  /** True when `enablePagination` pages a Client Row Model. */
  getIsClientPaging: () => boolean
  /** Page shown: `pagination.pageIndex`, or the last page when there are fewer. */
  getClientPageIndex: () => number
  /** Goes to the page the row is on, if it is on another one. */
  showRowPage: (rowId: string) => void
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    clientPagingFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    clientPagingFeature: TableOptions_ClientPaging
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    clientPagingFeature: Table_ClientPaging
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyRow = Row<TableFeatures, RowData>

interface PagingTable extends Table_ClientPaging {
  options: TableOptions_ClientPaging & { dataSource?: unknown }
  atoms: {
    pagination: { get: () => PaginationState }
    sorting?: { get: () => unknown }
    grouping?: { get: () => unknown }
    editingRow?: { get: () => { rowId: string } | null }
    editingCell?: { get: () => { rowId: string } | null }
  }
  getPrePaginatedRowModel: () => {
    rows: AnyRow[]
    rowsById: Record<string, AnyRow>
  }
  autoResetPageIndex: () => void
  setPageIndex: (pageIndex: number) => void
  setFocusedCell?: (rowId: string, columnId: string) => void
}

/** Whether only one page of the rows held in the browser is shown. */
export const isClientPaging = (anyTable: unknown) =>
  !!(anyTable as Partial<Table_ClientPaging>).getIsClientPaging?.()

function shownPagination(table: PagingTable): PaginationState {
  const state = table.atoms.pagination.get()
  const rowCount = table.getPrePaginatedRowModel().rows.length
  const last = Math.max(0, Math.ceil(rowCount / state.pageSize) - 1)
  return state.pageIndex <= last ? state : { ...state, pageIndex: last }
}

// What a page number is counted over: a change starts again at the first page.
const queryKey = (table: PagingTable) =>
  JSON.stringify([
    table.atoms.sorting?.get(),
    table.atoms.grouping?.get(),
    getCurrentFilters(table),
  ])

const queryKeys = new WeakMap<object, string>()

/** Keeps the page after filters, sort and page were set together. */
export function keepClientPage(table: unknown) {
  if (!isClientPaging(table)) return
  queryKeys.set(table as object, queryKey(table as PagingTable))
}

const getEditingRowId = (table: PagingTable) =>
  (table.atoms.editingRow?.get() ?? table.atoms.editingCell?.get())?.rowId

// Page of a row in the paged rows; undefined for pinned rows, which are on every page.
function getRowPage(table: PagingTable, rowId: string) {
  const { rows, rowsById } = table.getPrePaginatedRowModel()
  const row = rowsById[rowId] as
    (AnyRow & { getIsPinned?: () => unknown }) | undefined
  if (!row || row.getIsPinned?.()) return undefined
  // a page counts top-level rows; the rows below them come along
  const topId = (row.getParentRows()[0] ?? row).id
  const index = rows.findIndex((candidate) => candidate.id === topId)
  if (index < 0) return undefined
  return Math.floor(index / table.atoms.pagination.get().pageSize)
}

// The row being edited comes along to other pages, on the side its own page is.
function withEditingRow<TModel extends { rows: AnyRow[] }>(
  table: PagingTable,
  model: TModel
): TModel {
  const rowId = getEditingRowId(table)
  const rowPage = rowId === undefined ? undefined : getRowPage(table, rowId)
  const page = table.getClientPageIndex()
  if (rowPage === undefined || rowPage === page) return model
  const row = table.getPrePaginatedRowModel().rowsById[rowId!]!
  const rows = rowPage < page ? [row, ...model.rows] : [...model.rows, row]
  return { ...model, rows }
}

/** The page of rows shown, or every row when paging is off. */
export function createClientPagedRowModel(): ReturnType<
  typeof createPaginatedRowModel
> {
  return (anyTable) => {
    const table = anyTable as unknown as PagingTable
    let shown: PaginationState | undefined
    const pagination = {
      get: () => {
        const next = shownPagination(table)
        if (
          next.pageIndex !== shown?.pageIndex ||
          next.pageSize !== shown.pageSize
        ) {
          shown = next
        }
        return shown
      },
    }
    const atoms = Object.create(table.atoms, {
      pagination: { value: pagination },
    })
    const paged = createPaginatedRowModel()(
      Object.create(table, { atoms: { value: atoms } })
    )
    let last: { deps: unknown[]; model: ReturnType<typeof paged> } | undefined
    return () => {
      if (!isClientPaging(table)) return anyTable.getPrePaginatedRowModel()
      if (!queryKeys.has(table)) queryKeys.set(table, queryKey(table))
      const model = paged()
      const deps = [model, getEditingRowId(table)]
      if (!last || deps.some((dep, i) => dep !== last!.deps[i])) {
        last = {
          deps,
          model: withEditingRow(
            table,
            model as unknown as { rows: AnyRow[] }
          ) as unknown as typeof model,
        }
      }
      return last.model
    }
  }
}

function showRowPage(table: PagingTable, rowId: string) {
  // the row being edited is on every page
  if (!isClientPaging(table) || rowId === getEditingRowId(table)) return
  const page = getRowPage(table, rowId)
  if (page !== undefined && page !== table.getClientPageIndex()) {
    table.setPageIndex(page)
  }
}

export const clientPagingFeature: TableFeature = {
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as PagingTable
    const stock = {
      autoResetPageIndex: table.autoResetPageIndex,
      setFocusedCell: table.setFocusedCell,
    }
    assignTableAPIs("clientPagingFeature", anyTable, {
      table_getIsClientPaging: {
        fn: () =>
          table.options.enablePagination === true && !table.options.dataSource,
      },
      table_getClientPageIndex: { fn: () => shownPagination(table).pageIndex },
      table_showRowPage: { fn: (rowId: string) => showRowPage(table, rowId) },
      // runs whenever the rows change; an edit keeps the page
      table_autoResetPageIndex: {
        fn: () => {
          if (!isClientPaging(table)) return stock.autoResetPageIndex()
          const key = queryKey(table)
          const previous = queryKeys.get(table)
          queryKeys.set(table, key)
          if (previous === undefined || previous === key) return
          if (table.atoms.pagination.get().pageIndex > 0) table.setPageIndex(0)
        },
      },
      // undo and find focus cells on any page
      ...(stock.setFocusedCell && {
        table_setFocusedCell: {
          fn: (rowId: string, columnId: string) => {
            stock.setFocusedCell!(rowId, columnId)
            showRowPage(table, rowId)
          },
        },
      }),
    })
  },
}
