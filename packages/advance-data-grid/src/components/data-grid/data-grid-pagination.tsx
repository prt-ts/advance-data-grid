"use client"

import type { RowData } from "@tanstack/react-table"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import {
  defaultPageSizeOptions,
  usePagination,
  type DataGridPaginationContext,
  type DataGridPaginationTemplate,
} from "@/shared/use-pagination"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridPaginationContext, DataGridPaginationTemplate }

export interface DataGridPaginationProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"nav">, "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Choices for rows per page; the current page size is always listed. */
  pageSizeOptions?: number[]
  /** Replaces the content; default shows `parts.pageSize`, `parts.range`, then `parts.pages`. */
  children?: DataGridPaginationTemplate<TData>
}

/** Page controls for `enablePagination`, or `serverPaging` with a Data Source. */
export const DataGridPagination = forwardRef(function DataGridPagination<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  pageSizeOptions = defaultPageSizeOptions,
  className,
  children,
  ...props
}: DataGridPaginationProps<TData>) {
  const pages = usePagination(gridProp, pageSizeOptions)
  if (!pages) return null
  const { rtl, size } = pages
  const iconButton = (
    buttonProps: typeof pages.first,
    Icon: typeof ChevronLeftIcon
  ) => (
    <Button type="button" variant="ghost" size="icon-sm" {...buttonProps}>
      <Icon aria-hidden="true" />
    </Button>
  )

  const parts = {
    pageSize: (
      <div className="flex items-center gap-2">
        <label htmlFor={size.id} className="text-muted-foreground">
          {size.label}
        </label>
        <NativeSelect
          id={size.id}
          size="sm"
          value={size.value}
          onChange={(event) => size.onChange(event.target.value)}
        >
          {size.options.map(({ value, label }) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    ),
    range: (
      <span
        aria-live="polite"
        data-slot="data-grid-pagination-range"
        className="whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {pages.range}
      </span>
    ),
    pages: (
      <div className="flex items-center gap-1">
        {iconButton(pages.first, rtl ? ChevronsRightIcon : ChevronsLeftIcon)}
        {iconButton(pages.previous, rtl ? ChevronRightIcon : ChevronLeftIcon)}
        {pages.pages.map((page, i) =>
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
              key={page.key}
              type="button"
              variant={page.current ? "outline" : "ghost"}
              size="sm"
              className="min-w-8 tabular-nums"
              {...page.buttonProps}
            >
              {page.label}
            </Button>
          )
        )}
        {iconButton(pages.next, rtl ? ChevronLeftIcon : ChevronRightIcon)}
        {iconButton(pages.last, rtl ? ChevronsLeftIcon : ChevronsRightIcon)}
      </div>
    ),
  }

  return (
    <nav
      aria-label={pages.label}
      data-slot="data-grid-pagination"
      dir={pages.dir}
      className={cn(
        "flex flex-wrap items-center justify-end gap-x-4 gap-y-2 px-3 py-2 text-sm",
        className
      )}
      {...props}
    >
      {children ? (
        children({
          ...(pages.context as Omit<DataGridPaginationContext<TData>, "parts">),
          parts,
        })
      ) : (
        <>
          {parts.pageSize}
          {parts.range}
          {parts.pages}
        </>
      )}
    </nav>
  )
})
