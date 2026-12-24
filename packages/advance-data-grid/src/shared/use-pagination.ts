"use client"

import type { RowData } from "@tanstack/react-table"
import { useId, useSyncExternalStore, type ReactNode } from "react"

import type { DataGridInstance } from "@/headless/features"
import { getGridRowModel } from "@/headless/grid-row-model"
import { useGridProp } from "@/shared/use-grid-prop"

export const defaultPageSizeOptions = [20, 50, 100, 500]

export interface DataGridPaginationContext<TData extends RowData = RowData> {
  grid: DataGridInstance<TData, unknown>
  /** The page shown, counted from 0. */
  pageIndex: number
  /** The number of pages; -1 while a Data Source hasn't said how many rows there are. */
  pageCount: number
  pageSize: number
  /** The page's first and last row, counted from 1; both 0 when there are no rows. */
  firstRow: number
  lastRow: number
  /** The number of rows on all pages; undefined while it isn't known. */
  total: number | undefined
  /** The built-in pieces, to place where you want them. */
  parts: { pageSize: ReactNode; range: ReactNode; pages: ReactNode }
}

/** Draws the page controls' content. */
export type DataGridPaginationTemplate<TData extends RowData = RowData> = (
  context: DataGridPaginationContext<TData>
) => ReactNode

// page indexes to show as buttons, with "gap" for the ones left out
function pageButtons(pageIndex: number, pageCount: number) {
  if (pageCount === 0) return []
  const last = pageCount === -1 ? pageIndex + 1 : pageCount - 1
  const pages = new Set([0, last])
  for (let i = pageIndex - 1; i <= pageIndex + 1; i++) {
    if (i >= 0 && i <= last) pages.add(i)
  }
  const sorted = [...pages].sort((a, b) => a - b)
  const buttons: (number | "gap")[] = []
  for (const page of sorted) {
    const previous = buttons.at(-1)
    if (typeof previous === "number" && page - previous === 2) {
      buttons.push(previous + 1)
    } else if (typeof previous === "number" && page - previous > 2) {
      buttons.push("gap")
    }
    buttons.push(page)
  }
  return buttons
}

/** The page controls' state and actions; undefined when the grid has no pages. */
export function usePagination(gridProp: unknown, pageSizeOptions: number[]) {
  const grid = useGridProp(gridProp, "DataGridPagination")
  const pagination = grid.atoms.pagination
  const { pageSize } = useSyncExternalStore(
    (listener) => {
      const subscription = pagination.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => pagination.get(),
    () => pagination.get()
  )
  useSyncExternalStore(
    grid.subscribeServerRows,
    grid.getServerRowsVersion,
    grid.getServerRowsVersion
  )
  const selectId = useId()
  const text = grid.getText()
  const number = new Intl.NumberFormat(grid.getLocale())
  const rtl = grid.getDirection() === "rtl"
  const page = getGridRowModel(grid).getPage()
  if (!page) return undefined
  const { pageIndex, offset, rowCount, total } = page
  const pageCount = grid.getPageCount()
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort(
    (a, b) => a - b
  )
  const firstRow = rowCount > 0 ? offset + 1 : 0
  const lastRow = offset + rowCount
  return {
    context: { grid, pageIndex, pageCount, pageSize, firstRow, lastRow, total },
    label: text.paginationLabel,
    dir: grid.getDirection(),
    rtl,
    size: {
      id: selectId,
      label: text.paginationPageSize,
      value: pageSize,
      options: sizes.map((size) => ({
        value: size,
        label: number.format(size),
      })),
      onChange: (value: string) => grid.setPageSize(Number(value)),
    },
    range: text.paginationRange({
      first: number.format(firstRow),
      last: number.format(lastRow),
      count: total === undefined ? undefined : number.format(total),
    }),
    first: {
      "aria-label": text.paginationFirstPage,
      disabled: !grid.getCanPreviousPage(),
      onClick: () => grid.firstPage(),
    },
    previous: {
      "aria-label": text.paginationPreviousPage,
      disabled: !grid.getCanPreviousPage(),
      onClick: () => grid.previousPage(),
    },
    next: {
      "aria-label": text.paginationNextPage,
      disabled: !grid.getCanNextPage(),
      onClick: () => grid.nextPage(),
    },
    last: {
      "aria-label": text.paginationLastPage,
      disabled: !grid.getCanLastPage(),
      onClick: () => grid.lastPage(),
    },
    pages: pageButtons(pageIndex, pageCount).map((page) =>
      page === "gap"
        ? page
        : {
            key: page,
            current: page === pageIndex,
            label: number.format(page + 1),
            buttonProps: {
              "aria-label": text.paginationPage({
                page: number.format(page + 1),
              }),
              "aria-current":
                page === pageIndex ? ("page" as const) : undefined,
              onClick: () => grid.setPageIndex(page),
            },
          }
    ),
  }
}
