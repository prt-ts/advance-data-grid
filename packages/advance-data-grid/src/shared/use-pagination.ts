"use client"

import { useId, useSyncExternalStore } from "react"

import { getGridRowModel } from "@/headless/grid-row-model"
import { useGridProp } from "@/shared/use-grid-prop"

export const defaultPageSizeOptions = [20, 50, 100, 500]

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
  return {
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
      first: number.format(rowCount > 0 ? offset + 1 : 0),
      last: number.format(offset + rowCount),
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
