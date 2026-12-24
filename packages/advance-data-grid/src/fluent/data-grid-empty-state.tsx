"use client"

import { Button, makeStyles, tokens } from "@fluentui/react-components"
import type { ComponentProps } from "react"

import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import { useEmptyState } from "@/shared/use-empty-state"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridEmptyStateProps extends Omit<
  ComponentProps<"div">,
  "role"
> {
  reason: DataGridEmptyReason
}

const useStyles = makeStyles({
  message: {
    display: "flex",
    flexGrow: 1,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacingVerticalM,
    paddingBlock: "40px",
    paddingInline: tokens.spacingHorizontalL,
    textAlign: "center",
    color: tokens.colorNeutralForeground3,
  },
})

export const DataGridEmptyState = forwardRef(function DataGridEmptyState({
  reason,
  className,
  style,
  children,
  ref,
  ...props
}: DataGridEmptyStateProps) {
  const styles = useStyles()
  const { rowProps, cellProps, message, clearFilters } = useEmptyState({
    reason,
    ref,
    style,
  })
  return (
    <div {...rowProps} className={className} {...props}>
      <div {...cellProps} className={styles.message}>
        {children ?? (
          <>
            <span>{message}</span>
            {clearFilters ? (
              <Button size="small" onClick={clearFilters.run}>
                {clearFilters.label}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
})
