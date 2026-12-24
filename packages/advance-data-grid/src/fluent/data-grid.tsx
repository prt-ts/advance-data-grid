"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ReactNode } from "react"

import type { DataGridOptions } from "@/headless/features"
import { DataGridBody } from "@/fluent/data-grid-body"
import {
  DataGridColumnMenu,
  type DataGridColumnMenuContext,
} from "@/fluent/data-grid-column-menu"
import { DataGridDraftActions } from "@/fluent/data-grid-draft-actions"
import { DataGridHeader } from "@/fluent/data-grid-header"
import { DataGridHistoryActions } from "@/fluent/data-grid-history-actions"
import { DataGridRoot, type DataGridRootProps } from "@/fluent/data-grid-root"
import { DataGridRowEditActions } from "@/fluent/data-grid-row-edit-actions"
import { useDataGrid } from "@/fluent/use-data-grid"

const useStyles = makeStyles({
  toolbar: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
  },
})

export type DataGridProps<TData extends RowData> = DataGridOptions<TData> &
  Pick<
    DataGridRootProps<TData>,
    | "aria-label"
    | "aria-labelledby"
    | "className"
    | "style"
    | "rowHeight"
    | "estimatedRowHeight"
    | "headerHeight"
    | "animate"
  > & {
    /** Shows Undo and Redo buttons above the grid. */
    undoRedo?: boolean
    /** Replaces the column menu's content. */
    columnMenu?: (context: DataGridColumnMenuContext<TData>) => ReactNode
  }

/** The ready-made Fluent Grid. A preview: not every feature of the shadcn Grid is here yet. */
export function DataGrid<TData extends RowData>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  style,
  rowHeight,
  estimatedRowHeight,
  headerHeight,
  animate,
  undoRedo,
  columnMenu,
  ...options
}: DataGridProps<TData>) {
  const styles = useStyles()
  const grid = useDataGrid(options)
  const draftActions = options.commitMode === "batch"
  const rowEditActions = options.editMode === "row"
  const toolbar =
    undoRedo || draftActions || rowEditActions ? (
      <div data-slot="data-grid-toolbar" className={styles.toolbar}>
        {undoRedo ? <DataGridHistoryActions grid={grid} /> : null}
        {rowEditActions ? <DataGridRowEditActions grid={grid} /> : null}
        {draftActions ? <DataGridDraftActions grid={grid} /> : null}
      </div>
    ) : undefined
  return (
    <DataGridRoot
      grid={grid}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={className}
      style={style}
      rowHeight={rowHeight}
      estimatedRowHeight={estimatedRowHeight}
      headerHeight={headerHeight}
      animate={animate}
      toolbar={toolbar}
    >
      <DataGridHeader
        columnMenu={
          columnMenu ? (
            <DataGridColumnMenu<TData>>{columnMenu}</DataGridColumnMenu>
          ) : undefined
        }
      />
      <DataGridBody />
    </DataGridRoot>
  )
}
