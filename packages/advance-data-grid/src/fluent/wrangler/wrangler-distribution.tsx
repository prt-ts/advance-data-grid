"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"

import type { WranglerColumn } from "@/shared/wrangler/table"
import { useDistribution } from "@/shared/wrangler/use-distribution"

const useStyles = makeStyles({
  chart: { display: "flex", alignItems: "flex-end", gap: "1px" },
  slot: {
    display: "flex",
    alignItems: "flex-end",
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
    height: "100%",
  },
  bar: {
    width: "100%",
    borderStartStartRadius: tokens.borderRadiusSmall,
    borderStartEndRadius: tokens.borderRadiusSmall,
    backgroundColor: tokens.colorCompoundBrandStroke,
    ":hover": { backgroundColor: tokens.colorCompoundBrandStrokeHover },
    // forced colors drop backgrounds
    "@media (forced-colors: active)": { backgroundColor: "CanvasText" },
  },
})

/** A histogram for numbers and dates, or bars of the most common values. */
export function WranglerDistribution({
  column,
  limit,
  className,
}: {
  column: WranglerColumn
  limit?: number
  className?: string
}) {
  const styles = useStyles()
  const { chartProps, bars } = useDistribution(column, limit)
  if (!bars.length) return <div className={className} />
  return (
    <div {...chartProps} className={mergeClasses(styles.chart, className)}>
      {bars.map(({ title, style }, index) => (
        <span key={index} title={title} className={styles.slot}>
          <span className={styles.bar} style={style} />
        </span>
      ))}
    </div>
  )
}
