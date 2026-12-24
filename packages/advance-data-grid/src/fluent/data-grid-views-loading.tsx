"use client"

import {
  makeStyles,
  Skeleton,
  SkeletonItem,
  tokens,
} from "@fluentui/react-components"
import type { ComponentProps } from "react"

import { DataGridFrame } from "@/fluent/data-grid-frame"

const useStyles = makeStyles({
  row: {
    boxSizing: "border-box",
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    height: "36px",
    paddingInline: tokens.spacingHorizontalM,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  bar: { width: "100%" },
})

/** Holds the Grid's place while its saved views load. */
export function DataGridViewsLoading({
  label,
  ...props
}: ComponentProps<"div"> & { label: string }) {
  const styles = useStyles()
  return (
    <DataGridFrame
      role="status"
      aria-label={label}
      {...props}
      data-slot="data-grid-views-loading"
    >
      <Skeleton aria-hidden>
        {Array.from({ length: 9 }, (_, row) => (
          <div key={row} className={styles.row}>
            <SkeletonItem size={12} className={styles.bar} />
          </div>
        ))}
      </Skeleton>
    </DataGridFrame>
  )
}
