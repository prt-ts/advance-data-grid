"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import { useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import { DataGridEmptyState } from "@/fluent/data-grid-empty-state"
import { DataGridDetailRow } from "@/fluent/data-grid-detail-row"
import { DataGridGrandTotalRow } from "@/fluent/data-grid-grand-total-row"
import { DataGridCellMenu } from "@/fluent/data-grid-cell-menu"
import { DataGridRow } from "@/fluent/data-grid-row"
import { DataGridRowsError } from "@/fluent/data-grid-rows-error"
import { DataGridSkeletonRow } from "@/fluent/data-grid-skeleton"
import {
  DataGridBodyRows,
  type DataGridBodyParts,
} from "@/shared/data-grid-body-rows"
import type { DataGridEmptyStateContext } from "@/shared/empty-state"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  scrollSkeleton: {
    color: tokens.colorNeutralStencil1,
    "@media (forced-colors: active)": { display: "none" },
  },
  pinnedRows: {
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow4,
  },
  stickyRow: { backgroundColor: tokens.colorNeutralBackground1 },
})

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
  /** The cell menu; default `<DataGridCellMenu />`, `null` for none. */
  cellMenu?: ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderDetailRow = (row: GridRow<RowData>) => (
  <DataGridDetailRow row={row} />
)

export const DataGridBody = forwardRef(function DataGridBody<
  TData extends RowData = RowData,
>({
  grandTotalRow = <DataGridGrandTotalRow />,
  cellMenu = <DataGridCellMenu />,
  ref,
  ...props
}: DataGridBodyProps<TData>) {
  const styles = useStyles()
  const parts = useMemo<DataGridBodyParts>(
    () => ({
      row: renderRow,
      skeletonRow: <DataGridSkeletonRow />,
      emptyState: (reason, children) => (
        <DataGridEmptyState reason={reason}>{children}</DataGridEmptyState>
      ),
      rowsError: (failed) => <DataGridRowsError {...failed} />,
      detailRow: renderDetailRow,
      pinnedRowsClassName: styles.pinnedRows,
      stickyRowClassName: styles.stickyRow,
      scrollSkeletonClassName: styles.scrollSkeleton,
    }),
    [styles.pinnedRows, styles.stickyRow, styles.scrollSkeleton]
  )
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
