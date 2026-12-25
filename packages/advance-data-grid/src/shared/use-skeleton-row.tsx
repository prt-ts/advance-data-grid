"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties, ReactNode } from "react"

import type { DataGridSkeletonKind } from "@/headless/data-types"
import type { GridColumn } from "@/headless/features"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  renderColumnWindow,
} from "@/shared/column-window"
import {
  cellPaddingInline,
  ColumnIndexContext,
  useColumnIndex,
  useColumnStripe,
  useGridContext,
  useRowPosition,
  useRowStripe,
  useCellBorder,
} from "@/shared/data-grid-context"

type Style = ComponentProps<"div">["style"]

/** A Loading Skeleton row: its place and one cell per visible column. */
export function useSkeletonRow({
  renderCell,
  style,
}: {
  renderCell: (column: GridColumn<RowData>) => ReactNode
  style: Style
}) {
  const position = useRowPosition("DataGridSkeletonRow")
  const striped = useRowStripe(position.index)
  return {
    rowProps: {
      role: "row",
      "aria-rowindex": position.ariaRowIndex,
      "aria-busy": true,
      "data-slot": "data-grid-skeleton-row",
      "data-striped": striped,
      style: {
        display: "flex",
        position: "absolute",
        top: 0,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
        transform: `translateY(${position.start}px)`,
        ...style,
      } as CSSProperties,
    },
    cells: renderColumnWindow(position, position.columns, (column, index) => (
      <ColumnIndexContext.Provider key={column.id} value={index}>
        {renderCell(column)}
      </ColumnIndexContext.Provider>
    )),
  }
}

/** A Loading Skeleton cell: its column's width and pinning, and what to draw in it. */
export function useSkeletonCell<TData extends RowData>({
  column,
  style,
}: {
  column: GridColumn<TData>
  style: Style
}) {
  const columnIndex = useColumnIndex("DataGridSkeletonCell")
  const bordered = useCellBorder(column)
  const striped = useColumnStripe(columnIndex)
  const position = useRowPosition("DataGridSkeletonCell")
  const grid = useGridContext("DataGridSkeletonCell")
  const rowIndex = position.ariaRowIndex - grid.getHeaderGroups().length - 1
  const kind = column.getSkeletonKind()
  const custom = column.columnDef.skeleton
  const pinned = column.getIsPinned()
  return {
    cellProps: {
      role: "gridcell",
      "aria-colindex": columnIndex + 1,
      "data-slot": "data-grid-skeleton-cell",
      "data-column-id": column.id,
      "data-skeleton": typeof custom === "function" ? "custom" : kind,
      "data-pinned": pinned || undefined,
      "data-striped": striped,
      "data-bordered": bordered,
      "data-pinned-edge": pinnedColumnEdge(column),
      style: {
        flex: "none",
        width: column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        ...pinnedColumnStyle(column),
        ...style,
      } as CSSProperties,
    },
    kind,
    pinned: pinned !== false,
    /** The column's own skeleton. */
    custom:
      typeof custom === "function" ? custom({ column, rowIndex }) : undefined,
    shapes:
      typeof custom === "function"
        ? []
        : skeletonShapes(kind, rowIndex + columnIndex),
  }
}

export interface SkeletonShape {
  round: boolean
  style: CSSProperties
}

const textWidths = ["80%", "55%", "70%", "45%", "65%"]

const bar = (width: CSSProperties["width"]): SkeletonShape => ({
  round: true,
  style: { height: 10, width, maxWidth: "100%" },
})

function skeletonShapes(
  kind: DataGridSkeletonKind,
  variant: number
): SkeletonShape[] {
  switch (kind) {
    case "number":
      return [bar("40%")]
    case "badge":
      return [
        { round: true, style: { height: 20, width: 56, maxWidth: "100%" } },
      ]
    case "checkbox":
      return [{ round: false, style: { height: 16, width: 16, flex: "none" } }]
    case "avatar":
      return [
        { round: true, style: { height: 24, width: 24, flex: "none" } },
        bar(textWidths[variant % textWidths.length]),
      ]
    default:
      return [bar(textWidths[variant % textWidths.length])]
  }
}
