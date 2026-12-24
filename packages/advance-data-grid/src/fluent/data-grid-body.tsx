"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import { useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import { DataGridDetailRow } from "@/fluent/data-grid-detail-row"
import { DataGridGrandTotalRow } from "@/fluent/data-grid-grand-total-row"
import { DataGridRow } from "@/fluent/data-grid-row"
import {
  DataGridBodyRows,
  type DataGridBodyParts,
} from "@/shared/data-grid-body-rows"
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
  /** Renders an open Detail Row; defaults to `<DataGridDetailRow row={row} />`. */
  detailRow?: (row: GridRow<TData>) => ReactNode
  /** Replaces the grand-total row (shown with the `grandTotalRow` option); defaults to `<DataGridGrandTotalRow />`. */
  grandTotalRow?: ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderDetailRow = (row: GridRow<RowData>) => (
  <DataGridDetailRow row={row} />
)
const renderNothing = () => null

export const DataGridBody = forwardRef(function DataGridBody<
  TData extends RowData = RowData,
>({
  grandTotalRow = <DataGridGrandTotalRow />,
  ref,
  ...props
}: DataGridBodyProps<TData>) {
  const styles = useStyles()
  const parts = useMemo<DataGridBodyParts>(
    () => ({
      row: renderRow,
      detailRow: renderDetailRow,
      skeletonRow: null,
      emptyState: renderNothing,
      rowsError: renderNothing,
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
      grandTotalRow={grandTotalRow}
      cellMenu={null}
    />
  )
})
