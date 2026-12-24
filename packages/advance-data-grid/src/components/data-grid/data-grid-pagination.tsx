"use client"

import type { RowData } from "@tanstack/react-table"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react"
import {
  useContext,
  useId,
  useSyncExternalStore,
  type ComponentProps,
} from "react"

import type { DataGridInstance } from "@/headless/features"
import { getGridRowModel } from "@/headless/grid-row-model"
import {
  GridContext,
  type AnyDataGrid,
} from "@/components/data-grid/data-grid-context"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridPaginationProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"nav">, "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Choices for rows per page; the current page size is always listed. */
  pageSizeOptions?: number[]
}

const defaultPageSizeOptions = [20, 50, 100, 500]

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

/** Page controls for `enablePagination`, or `serverPaging` with a Data Source. */
export const DataGridPagination = forwardRef(function DataGridPagination<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  pageSizeOptions = defaultPageSizeOptions,
  className,
  ...props
}: DataGridPaginationProps<TData>) {
  const contextGrid = useContext(GridContext)
  const grid = (gridProp ?? contextGrid) as AnyDataGrid | null
  if (!grid) {
    throw new Error(
      "DataGridPagination needs a grid prop outside <DataGridRoot>."
    )
  }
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
  if (!page) return null
  const { pageIndex, offset, rowCount, total } = page
  const pageCount = grid.getPageCount()
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort(
    (a, b) => a - b
  )
  const iconButton = (
    label: string,
    Icon: typeof ChevronLeftIcon,
    disabled: boolean,
    onClick: () => void
  ) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
    </Button>
  )

  return (
    <nav
      aria-label={text.paginationLabel}
      data-slot="data-grid-pagination"
      dir={grid.getDirection()}
      className={cn(
        "flex flex-wrap items-center justify-end gap-x-4 gap-y-2 px-3 py-2 text-sm",
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2">
        <label htmlFor={selectId} className="text-muted-foreground">
          {text.paginationPageSize}
        </label>
        <NativeSelect
          id={selectId}
          size="sm"
          value={pageSize}
          onChange={(event) => grid.setPageSize(Number(event.target.value))}
        >
          {sizes.map((size) => (
            <NativeSelectOption key={size} value={size}>
              {number.format(size)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <span
        aria-live="polite"
        data-slot="data-grid-pagination-range"
        className="whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {text.paginationRange({
          first: number.format(rowCount > 0 ? offset + 1 : 0),
          last: number.format(offset + rowCount),
          count: total === undefined ? undefined : number.format(total),
        })}
      </span>
      <div className="flex items-center gap-1">
        {iconButton(
          text.paginationFirstPage,
          rtl ? ChevronsRightIcon : ChevronsLeftIcon,
          !grid.getCanPreviousPage(),
          () => grid.firstPage()
        )}
        {iconButton(
          text.paginationPreviousPage,
          rtl ? ChevronRightIcon : ChevronLeftIcon,
          !grid.getCanPreviousPage(),
          () => grid.previousPage()
        )}
        {pageButtons(pageIndex, pageCount).map((page, i) =>
          page === "gap" ? (
            <span
              key={`gap-${i}`}
              aria-hidden="true"
              className="px-1 text-muted-foreground"
            >
              …
            </span>
          ) : (
            <Button
              key={page}
              type="button"
              variant={page === pageIndex ? "outline" : "ghost"}
              size="sm"
              className="min-w-8 tabular-nums"
              aria-label={text.paginationPage({
                page: number.format(page + 1),
              })}
              aria-current={page === pageIndex ? "page" : undefined}
              onClick={() => grid.setPageIndex(page)}
            >
              {number.format(page + 1)}
            </Button>
          )
        )}
        {iconButton(
          text.paginationNextPage,
          rtl ? ChevronLeftIcon : ChevronRightIcon,
          !grid.getCanNextPage(),
          () => grid.nextPage()
        )}
        {iconButton(
          text.paginationLastPage,
          rtl ? ChevronsLeftIcon : ChevronsRightIcon,
          !grid.getCanLastPage(),
          () => grid.lastPage()
        )}
      </div>
    </nav>
  )
})
