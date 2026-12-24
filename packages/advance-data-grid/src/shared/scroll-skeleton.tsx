import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type CSSProperties } from "react"

import type { DataGridSkeletonKind } from "@/headless/data-types"
import type { GridColumn } from "@/headless/features"
import type { PlacedRow } from "@/headless/row-placement"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { ColumnWindow } from "@/shared/column-window"

const cellPadding = 12
const shapes: Partial<
  Record<DataGridSkeletonKind, { width: number; height: number }>
> = {
  badge: { width: 56, height: 20 },
  checkbox: { width: 16, height: 16 },
}

// a band of the text color, `height` high in the middle of a row
const band = (rowHeight: number, height: number) => {
  const from = (rowHeight - height) / 2
  const to = from + height
  return `linear-gradient(transparent ${from}px, currentColor ${from}px ${to}px, transparent ${to}px)`
}

function skeletonBackground(
  columns: GridColumn<RowData>[],
  rowHeight: number,
  rtl: boolean
): CSSProperties {
  const images = [
    `linear-gradient(transparent ${rowHeight - 1}px, currentColor ${rowHeight - 1}px)`,
  ]
  const sizes = [`100% ${rowHeight}px`]
  const positions = ["0 0"]
  let start = 0
  for (const column of columns) {
    const kind = column.getSkeletonKind()
    const columnWidth = column.getSize()
    const inner = Math.max(0, columnWidth - 2 * cellPadding)
    const shape = shapes[kind]
    const width = Math.min(
      inner,
      shape?.width ?? Math.round(inner * (kind === "number" ? 0.4 : 0.6))
    )
    const offset = start + cellPadding + (kind === "number" ? inner - width : 0)
    images.push(band(rowHeight, shape?.height ?? 10))
    sizes.push(`${width}px ${rowHeight}px`)
    positions.push(`${rtl ? "right" : "left"} ${offset}px top 0`)
    start += columnWidth
  }
  return {
    backgroundImage: images.join(),
    backgroundSize: sizes.join(),
    backgroundPosition: positions.join(),
    backgroundRepeat: "repeat-y",
  }
}

/** The rendered rows without one kept far away, such as a row being dragged. */
function renderedArea(rows: PlacedRow[]) {
  let best = { top: 0, height: 0, count: 0 }
  let run = best
  let next = -1
  for (const { placement } of rows) {
    const { index, start, size } = placement
    run =
      index === next
        ? { ...run, height: start + size - run.top, count: run.count + 1 }
        : { top: start, height: size, count: 1 }
    next = index + 1
    if (run.count > best.count) best = run
  }
  return best
}

/**
 * Skeleton rows painted behind the Grid, for a scroll that runs ahead of the rendered rows.
 * The browser can show them while the Grid is still busy, as nothing has to be rendered.
 */
export const ScrollSkeleton = memo(function ScrollSkeleton({
  layout,
  rows,
  columnWindow,
  columnOffsets,
  rtl,
  className,
  coverClassName,
}: {
  layout: DataGridVirtualizer<RowData>
  rows: PlacedRow[]
  columnWindow: ColumnWindow
  /** Changes with any column's width. */
  columnOffsets: unknown
  rtl: boolean
  className: string
  /** Opaque: keeps the skeleton from showing through the rendered rows. */
  coverClassName: string
}) {
  const { columns, totalWidth, estimatedRowHeight } = layout
  const background = useMemo(
    () => skeletonBackground(columns, estimatedRowHeight, rtl),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the offsets stand for the columns' widths
    [columns, columnOffsets, estimatedRowHeight, rtl]
  )
  const { top, height } = renderedArea(rows)
  const { leadingGap, trailingGap } = columnWindow
  const start = leadingGap > 0 ? layout.startWidth + leadingGap : 0
  const end = trailingGap > 0 ? layout.endWidth + trailingGap : 0
  const area: CSSProperties = {
    position: "absolute",
    pointerEvents: "none",
    insetInlineStart: 0,
    top: layout.insets.top,
    width: totalWidth,
    height: Math.max(
      0,
      layout.totalHeight - layout.insets.top - layout.insets.bottom
    ),
  }
  return (
    <>
      <div
        aria-hidden
        data-slot="data-grid-scroll-skeleton"
        className={className}
        style={{ ...area, ...background }}
      />
      <div
        aria-hidden
        data-slot="data-grid-scroll-skeleton-cover"
        className={coverClassName}
        style={{
          ...area,
          insetInlineStart: start,
          top,
          width: totalWidth - start - end,
          height,
        }}
      />
    </>
  )
})
