"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import { useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import { DataGridCellMenu } from "@/fluent/data-grid-cell-menu"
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
  /** The cell menu; default `<DataGridCellMenu />`, `null` for none. */
  cellMenu?: ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderNothing = () => null

export const DataGridBody = forwardRef(function DataGridBody<
  TData extends RowData = RowData,
>({
  cellMenu = <DataGridCellMenu />,
  ref,
  ...props
}: DataGridBodyProps<TData>) {
  const styles = useStyles()
  const parts = useMemo<DataGridBodyParts>(
    () => ({
      row: renderRow,
      detailRow: renderNothing,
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
      grandTotalRow={null}
      cellMenu={cellMenu}
    />
  )
})
