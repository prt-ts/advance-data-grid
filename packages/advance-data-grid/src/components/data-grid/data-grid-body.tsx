"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import { DataGridCellMenu } from "@/components/data-grid/data-grid-cell-menu"
import { DataGridDetailRow } from "@/components/data-grid/data-grid-detail-row"
import { DataGridEmptyState } from "@/components/data-grid/data-grid-empty-state"
import { DataGridGrandTotalRow } from "@/components/data-grid/data-grid-grand-total-row"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { DataGridRowsError } from "@/components/data-grid/data-grid-rows-error"
import { DataGridSkeletonRow } from "@/components/data-grid/data-grid-skeleton"
import {
  DataGridBodyRows,
  type DataGridBodyParts,
} from "@/shared/data-grid-body-rows"
import type { DataGridEmptyStateContext } from "@/shared/empty-state"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
  /** Replaces the message shown when there are no rows or no rows match the filters. */
  emptyState?: (context: DataGridEmptyStateContext<TData>) => ReactNode
  /** Renders an open Detail Row; defaults to `<DataGridDetailRow row={row} />`. */
  detailRow?: (row: GridRow<TData>) => ReactNode
  /** Replaces the grand-total row (shown with the `grandTotalRow` option); defaults to `<DataGridGrandTotalRow />`. */
  grandTotalRow?: ReactNode
  /** The cell right-click menu; default `<DataGridCellMenu />`, `null` for the browser's menu. */
  cellMenu?: ReactNode
}

const parts: DataGridBodyParts = {
  row: (row) => <DataGridRow row={row} />,
  detailRow: (row) => <DataGridDetailRow row={row} />,
  skeletonRow: <DataGridSkeletonRow />,
  emptyState: (reason, children) => (
    <DataGridEmptyState reason={reason}>{children}</DataGridEmptyState>
  ),
  rowsError: (failed) => <DataGridRowsError {...failed} />,
  pinnedRowsClassName: "bg-background shadow-sm",
  stickyRowClassName: "bg-background",
  scrollSkeletonClassName: "text-muted forced-colors:hidden",
}

export const DataGridBody = forwardRef(function DataGridBody<
  TData extends RowData = RowData,
>({
  grandTotalRow = <DataGridGrandTotalRow />,
  cellMenu = <DataGridCellMenu />,
  ref,
  ...props
}: DataGridBodyProps<TData>) {
  return (
    <DataGridBodyRows
      {...props}
      bodyRef={ref}
      parts={parts}
      grandTotalRow={grandTotalRow}
      cellMenu={cellMenu}
    />
  )
})
