"use client"

import type { RowData } from "@tanstack/react-table"
import { memo, useMemo, type ComponentProps, type ReactNode } from "react"

import type { GridRow } from "@/headless/features"
import {
  RowPositionContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />

export function DataGridBody<TData extends RowData = RowData>({
  children,
  ...props
}: DataGridBodyProps<TData>) {
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const first = layout.virtualColumns[0]
  const last = layout.virtualColumns.at(-1)
  const columnSizes = layout.columns
    .slice(first?.index ?? 0, (last?.index ?? -1) + 1)
    .map((column) => column.getSize())
    .join()

  return (
    <div role="rowgroup" data-slot="data-grid-body" {...props}>
      {layout.virtualRows.map((virtualRow) => {
        const row = layout.rows[virtualRow.index]
        if (!row) return null
        return (
          <RowSlot
            key={virtualRow.key}
            row={row}
            render={render}
            ariaRowIndex={layout.headerRowCount + virtualRow.index + 1}
            start={virtualRow.start}
            size={virtualRow.size}
            columns={layout.columns}
            firstColumn={first?.index ?? 0}
            lastColumn={last?.index ?? -1}
            columnOffset={first?.start ?? 0}
            columnSizes={columnSizes}
          />
        )
      })}
    </div>
  )
}

interface RowSlotProps extends RowPosition {
  row: GridRow<RowData>
  render: (row: GridRow<RowData>) => ReactNode
  // re-renders the row when a visible column is resized
  columnSizes: string
}

const RowSlot = memo(function RowSlot({
  row,
  render,
  ariaRowIndex,
  start,
  size,
  columns,
  firstColumn,
  lastColumn,
  columnOffset,
}: RowSlotProps) {
  const position = useMemo(
    () => ({
      ariaRowIndex,
      start,
      size,
      columns,
      firstColumn,
      lastColumn,
      columnOffset,
    }),
    [ariaRowIndex, start, size, columns, firstColumn, lastColumn, columnOffset]
  )
  return <RowPositionContext value={position}>{render(row)}</RowPositionContext>
})
