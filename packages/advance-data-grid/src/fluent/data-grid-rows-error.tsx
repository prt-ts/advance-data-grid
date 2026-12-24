"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"

import {
  useRowsError,
  type DataGridRowsErrorProps,
} from "@/shared/use-rows-error"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridRowsErrorProps } from "@/shared/use-rows-error"

const useStyles = makeStyles({
  block: {
    boxSizing: "border-box",
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorStatusDangerBorder1}`,
    backgroundColor: tokens.colorStatusDangerBackground1,
  },
  message: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
    color: tokens.colorStatusDangerForeground1,
  },
})

/** Stands in for a block of Server Row Model rows that failed to load, with a retry. */
export const DataGridRowsError = forwardRef(function DataGridRowsError({
  startRow,
  endRow,
  ariaRowIndex,
  stickyTop = 0,
  className,
  style,
  children,
  ...props
}: DataGridRowsErrorProps) {
  const styles = useStyles()
  const { rowProps, cellProps, message, retryLabel, retry } = useRowsError({
    startRow,
    endRow,
    ariaRowIndex,
    stickyTop,
    style,
  })
  return (
    <div
      {...rowProps}
      className={mergeClasses(styles.block, className)}
      {...props}
    >
      <div {...cellProps} className={styles.message}>
        {children ?? (
          <>
            <span>{message}</span>
            <Button size="small" onClick={retry}>
              {retryLabel}
            </Button>
          </>
        )}
      </div>
    </div>
  )
})
