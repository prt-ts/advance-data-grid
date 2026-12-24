"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  Select,
  tokens,
} from "@fluentui/react-components"
import {
  ChevronDoubleLeft16Regular,
  ChevronDoubleRight16Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
} from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import {
  defaultPageSizeOptions,
  usePagination,
  type DataGridPaginationContext,
  type DataGridPaginationTemplate,
} from "@/shared/use-pagination"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  nav: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalS,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  size: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  muted: { color: tokens.colorNeutralForeground3 },
  range: { whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" },
  pages: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  page: { minWidth: "32px", fontVariantNumeric: "tabular-nums" },
})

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
  const styles = useStyles()
  const pages = usePagination(gridProp, pageSizeOptions)
  if (!pages) return null
  const { rtl, size } = pages
  const iconButton = (
    buttonProps: typeof pages.first,
    Icon: typeof ChevronLeft16Regular
  ) => (
    <Button appearance="subtle" size="small" icon={<Icon />} {...buttonProps} />
  )

  const parts = {
    pageSize: (
      <div className={styles.size}>
        <label htmlFor={size.id} className={styles.muted}>
          {size.label}
        </label>
        <Select
          id={size.id}
          size="small"
          value={size.value}
          onChange={(_, { value }) => size.onChange(value)}
        >
          {size.options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
    ),
    range: (
      <span
        aria-live="polite"
        data-slot="data-grid-pagination-range"
        className={mergeClasses(styles.muted, styles.range)}
      >
        {pages.range}
      </span>
    ),
    pages: (
      <div className={styles.pages}>
        {iconButton(
          pages.first,
          rtl ? ChevronDoubleRight16Regular : ChevronDoubleLeft16Regular
        )}
        {iconButton(
          pages.previous,
          rtl ? ChevronRight16Regular : ChevronLeft16Regular
        )}
        {pages.pages.map((page, i) =>
          page === "gap" ? (
            <span key={`gap-${i}`} aria-hidden="true" className={styles.muted}>
              …
            </span>
          ) : (
            <Button
              key={page.key}
              appearance={page.current ? "outline" : "subtle"}
              size="small"
              className={styles.page}
              {...page.buttonProps}
            >
              {page.label}
            </Button>
          )
        )}
        {iconButton(
          pages.next,
          rtl ? ChevronLeft16Regular : ChevronRight16Regular
        )}
        {iconButton(
          pages.last,
          rtl ? ChevronDoubleLeft16Regular : ChevronDoubleRight16Regular
        )}
      </div>
    ),
  }

  return (
    <nav
      aria-label={pages.label}
      data-slot="data-grid-pagination"
      dir={pages.dir}
      className={mergeClasses(styles.nav, className)}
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
