"use client"

import type { CellContext, RowData } from "@tanstack/react-table"
import { useMemo, type ComponentProps, type ComponentType } from "react"

import { summarizeSparkline, type FormatOptions } from "@/headless/data-types"
import type { DataGridFeatures } from "@/headless/features"
import { defaultDataGridText, type DataGridText } from "@/headless/grid-text"

export type SparklineType = "line" | "bar" | "area"

export type SparklineValue = number | null | undefined

export interface SparklineProps extends Omit<
  ComponentProps<"svg">,
  "values" | "type" | "role"
> {
  values: readonly SparklineValue[] | null | undefined
  /** `"line"` when omitted. */
  type?: SparklineType
  /** Replaces the text summary read by assistive technology. */
  label?: string
  /** Formats the numbers in the default summary. */
  locale?: string
  formatOptions?: FormatOptions
  /** Translates the default summary; missing keys stay English. */
  text?: Partial<DataGridText>
}

const noValues: readonly SparklineValue[] = []
const WIDTH = 100
const HEIGHT = 100

interface Point {
  x: number
  y: number
}

const isNumber = (value: SparklineValue): value is number =>
  typeof value === "number" && Number.isFinite(value)

function domain(values: readonly SparklineValue[], withZero: boolean) {
  let low = withZero ? 0 : Infinity
  let high = withZero ? 0 : -Infinity
  for (const value of values) {
    if (!isNumber(value)) continue
    low = Math.min(low, value)
    high = Math.max(high, value)
  }
  if (low === Infinity) return null
  return { low, high, span: high - low }
}

function lineGeometry(values: readonly SparklineValue[], area: boolean) {
  const range = domain(values, false)
  if (!range) return { line: "", fill: "" }
  const step = values.length > 1 ? WIDTH / (values.length - 1) : 0
  const segments: Point[][] = []
  let segment: Point[] = []
  values.forEach((value, index) => {
    if (!isNumber(value)) {
      if (segment.length) segments.push(segment)
      segment = []
      return
    }
    const x = values.length > 1 ? index * step : WIDTH / 2
    const y = range.span
      ? HEIGHT - ((value - range.low) / range.span) * HEIGHT
      : HEIGHT / 2
    segment.push({ x, y })
  })
  if (segment.length) segments.push(segment)

  const toPath = (points: Point[]) =>
    points.map(({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`).join("")
  const line = segments
    .map((points) =>
      points.length === 1
        ? `M${points[0]!.x - 0.5} ${points[0]!.y}h1`
        : toPath(points)
    )
    .join("")
  const fill = area
    ? segments
        .map(
          (points) =>
            `${toPath(points)}L${points[points.length - 1]!.x} ${HEIGHT}L${points[0]!.x} ${HEIGHT}Z`
        )
        .join("")
    : ""
  return { line, fill }
}

function barGeometry(values: readonly SparklineValue[]) {
  const range = domain(values, true)
  if (!range) return []
  const slot = WIDTH / values.length
  const scale = range.span ? HEIGHT / range.span : 0
  const baseline = range.high * scale
  return values.flatMap((value, index) => {
    if (!isNumber(value)) return []
    const height = Math.abs(value) * scale
    return [
      {
        index,
        x: index * slot + slot * 0.15,
        width: slot * 0.7,
        y: value >= 0 ? baseline - height : baseline,
        height,
        negative: value < 0,
      },
    ]
  })
}

/** The shapes and `<svg>` attributes of a small trend chart that stretches to its container's width. */
export function useSparkline({
  values,
  type = "line",
  label,
  locale,
  formatOptions,
  text,
  style,
  height = 20,
}: Omit<SparklineProps, "className">) {
  const series = values ?? noValues
  const geometry = useMemo(
    () =>
      type === "bar"
        ? { bars: barGeometry(series), line: "", fill: "" }
        : { bars: [], ...lineGeometry(series, type === "area") },
    [series, type]
  )
  return {
    svgProps: {
      role: "img",
      "aria-label":
        label ??
        summarizeSparkline(series, {
          locale,
          formatOptions,
          text: text ? { ...defaultDataGridText, ...text } : undefined,
        }),
      "data-slot": "sparkline",
      "data-type": type,
      viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
      preserveAspectRatio: "none",
      height,
      style: {
        display: "block",
        flex: "1 1 auto",
        minWidth: 0,
        width: "100%",
        overflow: "visible",
        ...style,
      },
    },
    fillProps: geometry.fill
      ? { d: geometry.fill, fill: "currentColor", fillOpacity: 0.2 }
      : undefined,
    lineProps: geometry.line
      ? ({
          d: geometry.line,
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinejoin: "round",
          strokeLinecap: "round",
          vectorEffect: "non-scaling-stroke",
        } as const)
      : undefined,
    bars: geometry.bars.map(({ index, negative, ...rect }) => ({
      key: index,
      negative,
      rectProps: { ...rect, fill: "currentColor" },
    })),
  }
}

export type SparklineCellOptions = Pick<
  SparklineProps,
  "type" | "height" | "className"
>

/** Makes a column `cell` renderer that draws the cell's array of numbers with `Sparkline`. */
export function createSparklineCell<TData extends RowData>(
  Sparkline: ComponentType<SparklineProps>,
  options: SparklineCellOptions
) {
  return function SparklineCell({
    cell,
    table,
  }: CellContext<DataGridFeatures, TData, unknown>) {
    const values = cell.getValue() as SparklineProps["values"]
    return (
      <Sparkline
        {...options}
        values={values}
        locale={table.getLocale()}
        text={table.getText()}
        label={
          cell.column.getDataType() === "sparkline"
            ? cell.getFormattedValue()
            : undefined
        }
      />
    )
  }
}
