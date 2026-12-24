"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import type { RowData } from "@tanstack/react-table"
import { memo } from "react"

import {
  createSparklineCell,
  useSparkline,
  type SparklineCellOptions,
  type SparklineProps,
} from "@/shared/sparkline"
import { forwardRef } from "@/lib/forward-ref"

export type {
  SparklineCellOptions,
  SparklineProps,
  SparklineType,
  SparklineValue,
} from "@/shared/sparkline"

const useStyles = makeStyles({
  chart: { color: tokens.colorCompoundBrandStroke },
  negative: { color: tokens.colorStatusDangerForeground1 },
})

/** A small trend chart drawn with plain SVG; it stretches to its container's width. */
export const Sparkline = memo(
  forwardRef(function Sparkline({
    values,
    type,
    label,
    locale,
    formatOptions,
    text,
    className,
    style,
    height,
    ...props
  }: SparklineProps) {
    const styles = useStyles()
    const { svgProps, fillProps, lineProps, bars } = useSparkline({
      values,
      type,
      label,
      locale,
      formatOptions,
      text,
      style,
      height,
    })
    return (
      <svg
        {...svgProps}
        className={mergeClasses(styles.chart, className)}
        {...props}
      >
        {fillProps ? <path {...fillProps} /> : null}
        {lineProps ? <path {...lineProps} /> : null}
        {bars.map(({ key, negative, rectProps }) => (
          <rect
            key={key}
            {...rectProps}
            className={negative ? styles.negative : undefined}
          />
        ))}
      </svg>
    )
  })
)

/** A column `cell` renderer that draws the cell's array of numbers as a sparkline. */
export const sparklineCell = <TData extends RowData = RowData>(
  options: SparklineCellOptions = {}
) => createSparklineCell<TData>(Sparkline, options)
