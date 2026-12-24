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
import { useDraftActions } from "@/shared/use-edit-actions"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridDraftActionsProps<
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
  count: {
    color: tokens.colorNeutralForeground3,
    fontVariantNumeric: "tabular-nums",
  },
  error: { color: tokens.colorStatusDangerForeground1 },
})

/** The Draft's change count with Save and Discard buttons (batch Commit Mode). */
export const DataGridDraftActions = forwardRef(function DataGridDraftActions<
  TData extends RowData = RowData,
>({ grid, className, ...props }: DataGridDraftActionsProps<TData>) {
  const styles = useStyles()
  const { text, count, notSaved, save, discard } = useDraftActions(grid)
  return (
    <div
      role="group"
      aria-label={text.draftActions}
      data-slot="data-grid-draft-actions"
      className={mergeClasses(styles.actions, className)}
      {...props}
    >
      <span
        aria-live="polite"
        className={styles.count}
        data-slot="data-grid-draft-count"
      >
        {text.draftChangeCount({ count })}
      </span>
      <span
        aria-live="polite"
        className={styles.error}
        data-slot="data-grid-draft-not-saved"
      >
        {notSaved ? text.draftNotSaved({ count: notSaved }) : ""}
      </span>
      <Button
        size="small"
        appearance="primary"
        disabled={!count}
        onClick={save}
      >
        {text.saveDraft}
      </Button>
      <Button size="small" disabled={!count} onClick={discard}>
        {text.discardDraft}
      </Button>
    </div>
  )
})
