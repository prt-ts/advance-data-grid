import {
  assignTableAPIs,
  type RowData,
  type Table,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import type { Table_ServerRowModel } from "@/headless/server-row-model-feature"

declare module "@tanstack/table-core" {
  interface Plugins {
    serverPagingFeature: TableFeature
  }
}

interface PagingTable {
  getIsServerPaging: Table_ServerRowModel["getIsServerPaging"]
  getServerPageIndex: Table_ServerRowModel["getServerPageIndex"]
  getServerTotalRowCount: Table_ServerRowModel["getServerTotalRowCount"]
  atoms: { pagination: { get: () => { pageSize: number } } }
  getRowCount: () => number
  getPageCount: () => number
  getPageOptions: () => number[]
  getCanPreviousPage: () => boolean
  getCanNextPage: () => boolean
  getCanLastPage: () => boolean
  lastPage: () => void
  setPageIndex: (pageIndex: number) => void
}

/** Points the stock page APIs (`getPageCount`, `getCanNextPage`, ...) at the Data Source's total in page-number mode. */
export const serverPagingFeature: TableFeature = {
  constructTableAPIs: <TFeatures extends TableFeatures, TData extends RowData>(
    table: Table<TFeatures, TData>
  ) => {
    const grid = table as unknown as PagingTable
    const stock = {
      getRowCount: grid.getRowCount,
      getPageCount: grid.getPageCount,
      getPageOptions: grid.getPageOptions,
      getCanPreviousPage: grid.getCanPreviousPage,
      getCanNextPage: grid.getCanNextPage,
      getCanLastPage: grid.getCanLastPage,
      lastPage: grid.lastPage,
    }
    // -1 while the total is unknown
    const pageCount = () => {
      const total = grid.getServerTotalRowCount()
      if (total === undefined) return -1
      return Math.ceil(total / grid.atoms.pagination.get().pageSize)
    }
    const paged =
      <T>(server: () => T, fallback: () => T) =>
      () =>
        grid.getIsServerPaging() ? server() : fallback()
    assignTableAPIs("serverPagingFeature", table, {
      table_getRowCount: {
        fn: paged(() => grid.getServerTotalRowCount() ?? -1, stock.getRowCount),
      },
      table_getPageCount: { fn: paged(pageCount, stock.getPageCount) },
      table_getPageOptions: {
        fn: paged(
          () => Array.from({ length: Math.max(0, pageCount()) }, (_, i) => i),
          stock.getPageOptions
        ),
      },
      table_getCanPreviousPage: {
        fn: paged(
          () => grid.getServerPageIndex() > 0,
          stock.getCanPreviousPage
        ),
      },
      table_getCanNextPage: {
        fn: paged(() => {
          const count = pageCount()
          return count === -1 || grid.getServerPageIndex() < count - 1
        }, stock.getCanNextPage),
      },
      table_getCanLastPage: {
        fn: paged(
          () => grid.getServerPageIndex() < pageCount() - 1,
          stock.getCanLastPage
        ),
      },
      table_lastPage: {
        fn: paged(() => {
          const count = pageCount()
          if (count > 0) grid.setPageIndex(count - 1)
        }, stock.lastPage),
      },
    })
  },
}
