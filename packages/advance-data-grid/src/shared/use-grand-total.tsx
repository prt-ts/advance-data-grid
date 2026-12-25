"use client"

import type { RowData } from "@tanstack/react-table"
import type { ComponentProps, CSSProperties, ReactNode } from "react"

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
  useGridContext,
  useRowPosition,
  useCellBorder,
} from "@/shared/data-grid-context"

export interface DataGridGrandTotalRowProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (column: GridColumn<TData>) => ReactNode
}

export interface DataGridGrandTotalCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  column: GridColumn<TData>
}

/** The grand-total row: its place and one cell per column in view. */
export function useGrandTotalRow(
  renderCell: (column: GridColumn<RowData>) => ReactNode,
  style: CSSProperties | undefined
) {
  const position = useRowPosition("DataGridGrandTotalRow")
  return {
    rowProps: {
      role: "row",
      "aria-rowindex": position.ariaRowIndex,
      "data-slot": "data-grid-grand-total-row",
      style: {
        display: "flex",
        position: "absolute",
        top: position.start,
        insetInlineStart: 0,
        minWidth: "100%",
        height: position.size,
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

/** A column's Aggregation over all filtered rows. */
export function useGrandTotalCell<TData extends RowData>(
  column: GridColumn<TData>,
  style: CSSProperties | undefined
) {
  const grid = useGridContext("DataGridGrandTotalCell")
  const columnIndex = useColumnIndex("DataGridGrandTotalCell")
  const bordered = useCellBorder(column)
  const position = useRowPosition("DataGridGrandTotalCell")
  const pinned = column.getIsPinned()
  const value = column.accessorFn
    ? column.formatAggregationValue(column.getAggregationValue())
    : ""
  // the first value column carries the "Total" label when it has no total of its own
  const labelled =
    position.columns.find((other) => other.accessorFn) === (column as unknown)
  return {
    align: column.getDataTypeDefinition().align,
    pinned: pinned !== false,
    content: value || (labelled ? grid.getText().grandTotal : ""),
    cellProps: {
      role: "gridcell",
      "aria-colindex": columnIndex + 1,
      "data-slot": "data-grid-grand-total-cell",
      "data-column-id": column.id,
      "data-pinned": pinned || undefined,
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
  }
}
