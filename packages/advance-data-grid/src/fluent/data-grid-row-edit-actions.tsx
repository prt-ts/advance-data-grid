"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useRowEditActions } from "@/shared/use-edit-actions"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridRowEditActionsProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role" | "children"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
}

const useStyles = makeStyles({
  actions: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  error: { color: tokens.colorStatusDangerForeground1 },
})

/** Save row and Cancel buttons for the row being edited, with the reason a save was blocked (Row Editing Mode). */
export const DataGridRowEditActions = forwardRef(
  function DataGridRowEditActions<TData extends RowData = RowData>({
    grid,
    className,
    ...props
  }: DataGridRowEditActionsProps<TData>) {
    const styles = useStyles()
    const { text, editing, message, save, cancel } = useRowEditActions(grid)
    return (
      <div
        role="group"
        aria-label={text.rowEditActions}
        data-slot="data-grid-row-edit-actions"
        className={mergeClasses(styles.actions, className)}
        {...props}
      >
        <span
          aria-live="polite"
          className={styles.error}
          data-slot="data-grid-row-edit-error"
        >
          {message}
        </span>
        <Button
          size="small"
          appearance="primary"
          disabled={!editing}
          onClick={save}
        >
          {text.saveRow}
        </Button>
        <Button size="small" disabled={!editing} onClick={cancel}>
          {text.cancelRowEdit}
        </Button>
      </div>
    )
  }
)
