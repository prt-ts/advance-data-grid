"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import { ArrowRedo20Regular, ArrowUndo20Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useHistoryActions } from "@/shared/use-edit-actions"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridHistoryActionsProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

const useStyles = makeStyles({
  actions: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  mirrored: { transform: "scaleX(-1)" },
})

/** Undo and Redo buttons for the Grid's Edit Transactions. */
export const DataGridHistoryActions = forwardRef(
  function DataGridHistoryActions<TData extends RowData = RowData>({
    grid,
    className,
    ...props
  }: DataGridHistoryActionsProps<TData>) {
    const styles = useStyles()
    const { text, rtl, canUndo, canRedo, undo, redo } = useHistoryActions(grid)
    const icon = rtl ? styles.mirrored : undefined
    return (
      <div
        role="group"
        aria-label={text.historyActions}
        data-slot="data-grid-history-actions"
        className={mergeClasses(styles.actions, className)}
        {...props}
      >
        <Button
          appearance="subtle"
          aria-label={text.undo}
          title={text.undo}
          disabledFocusable={!canUndo}
          icon={<ArrowUndo20Regular className={icon} />}
          onClick={undo}
        />
        <Button
          appearance="subtle"
          aria-label={text.redo}
          title={text.redo}
          disabledFocusable={!canRedo}
          icon={<ArrowRedo20Regular className={icon} />}
          onClick={redo}
        />
      </div>
    )
  }
)
