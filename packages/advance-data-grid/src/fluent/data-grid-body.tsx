"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import { useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import { DataGridEmptyState } from "@/fluent/data-grid-empty-state"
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
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderNothing = () => null

export const DataGridBody = forwardRef(function DataGridBody<
  TData extends RowData = RowData,
>({ ref, ...props }: DataGridBodyProps<TData>) {
  const styles = useStyles()
  const parts = useMemo<DataGridBodyParts>(
    () => ({
      row: renderRow,
      detailRow: renderNothing,
      skeletonRow: <DataGridSkeletonRow />,
      emptyState: (reason, children) => (
        <DataGridEmptyState reason={reason}>{children}</DataGridEmptyState>
      ),
      rowsError: (failed) => <DataGridRowsError {...failed} />,
      pinnedRowsClassName: styles.pinnedRows,
      stickyRowClassName: styles.stickyRow,
    }),
    [styles.pinnedRows, styles.stickyRow]
  )
  return (
    <DataGridBodyRows
      {...props}
      bodyRef={ref}
      parts={parts}
      grandTotalRow={null}
      cellMenu={null}
    />
  )
})
