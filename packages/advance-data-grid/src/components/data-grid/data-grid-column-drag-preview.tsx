"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { CSSProperties, ReactNode } from "react"

import type {
  GridCell,
  GridColumn,
  GridHeader,
  GridRow,
} from "@/headless/features"
import { getRowCellSlots } from "@/headless/merged-cells"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  cellPaddingInline,
  type AnyDataGrid,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { defaultCellContent } from "@/components/data-grid/data-grid-cell"
import { useFindMatch } from "@/components/data-grid/data-grid-find"
import { cn } from "@/lib/utils"

/** The visible leaf columns a drag of `columnId` in pinned area `pinned` moves, in laid-out order. */
export function getDraggedColumns(
  layout: DataGridVirtualizer<RowData>,
  grid: AnyDataGrid,
  columnId: string,
  pinned: "start" | "end" | false
) {
  const leaves = new Set(grid.getColumn(columnId)?.getLeafColumns())
  return layout.columns.filter(
    (column) => leaves.has(column) && column.getIsPinned() === pinned
  )
}

interface PreviewRow {
  key: string
  row: GridRow<RowData>
  spanRowIndex: number
  isFirstRendered: boolean
  top: number
  height: number
  getRowsHeight: (count: number) => number
}

/** Drag preview of a column: its header plus the cells of the rendered rows, clipped like the grid. */
export function DataGridColumnDragPreview({
  grid,
  layout,
  header,
  columns,
}: {
  grid: AnyDataGrid
  layout: DataGridVirtualizer<RowData>
  header: GridHeader<RowData>
  columns: GridColumn<RowData>[]
}) {
  const isGroup = header.column.columns.length > 0
  const width = columns.reduce((total, column) => total + column.getSize(), 0)
  const first = columns[0] ? layout.columns.indexOf(columns[0]) : -1
  const last = first + columns.length - 1
  const spanIndex = grid.getCellSpanIndex() as RowPosition["spanIndex"]
  const leafHeaders = new Map(
    grid
      .getFlatHeaders()
      .filter((leaf) => leaf.subHeaders.length === 0 && !leaf.isPlaceholder)
      .map((leaf) => [leaf.column.id, leaf])
  )

  const element = layout.rowVirtualizer.scrollElement
  const scrollTop = element?.scrollTop ?? 0
  const clientHeight = element?.clientHeight ?? 0
  const headerBlock = layout.headerHeight * layout.headerRowCount
  const topHeight = layout.topLayout.height
  const bottomHeight = layout.bottomLayout.height
  const centerTop = headerBlock + topHeight
  const centerHeight = Math.max(
    0,
    Math.min(
      clientHeight - bottomHeight,
      layout.totalHeight - bottomHeight - scrollTop
    ) - centerTop
  )

  const pinnedRows = (
    rows: GridRow<RowData>[],
    starts: number[],
    sizes: number[],
    firstSpanIndex: number
  ): PreviewRow[] =>
    rows.map((row, i) => ({
      key: row.id,
      row,
      spanRowIndex: firstSpanIndex + i,
      isFirstRendered: false,
      top: starts[i] ?? 0,
      height: sizes[i] ?? 0,
      getRowsHeight: (count) =>
        sizes.slice(i, i + count).reduce((total, size) => total + size, 0),
    }))
  const measured = layout.rowVirtualizer.measurementsCache
  const firstRow = layout.virtualRows[0]?.index
  const centerRows: PreviewRow[] = layout.loading
    ? []
    : layout.virtualRows.flatMap((virtualRow) => {
        const row = layout.rows[virtualRow.index]
        if (!row) return []
        return {
          key: row.id,
          row,
          spanRowIndex: layout.topRows.length + virtualRow.index,
          isFirstRendered: virtualRow.index === firstRow,
          top: virtualRow.start - scrollTop - centerTop,
          height: row.getIsDetailRowOpen()
            ? layout.getRowHeight(virtualRow.index)
            : virtualRow.size,
          getRowsHeight: (count) => {
            const bottom = measured[virtualRow.index + count - 1]
            return bottom ? bottom.end - virtualRow.start : virtualRow.size
          },
        }
      })

  const renderRows = (rows: PreviewRow[], clipHeight: number) =>
    rows.map((item) => (
      <div
        key={item.key}
        style={{
          position: "absolute",
          top: item.top,
          insetInlineStart: 0,
          display: "flex",
          height: item.height,
        }}
      >
        {getRowCellSlots({
          row: item.row,
          rowIndex: item.spanRowIndex,
          columns: layout.columns,
          firstColumn: first,
          lastColumn: last,
          isFirstRenderedRow: item.isFirstRendered,
          spanIndex,
        }).map((slot) => {
          if (slot.kind === "covered") {
            const column = layout.columns[slot.columnIndex]
            return (
              <div
                key={`covered-${slot.columnIndex}`}
                style={{ flex: "none", width: column?.getSize() ?? 0 }}
              />
            )
          }
          const height =
            slot.rowSpan > 1 ? item.getRowsHeight(slot.rowSpan) : item.height
          // a merged cell's label stays in view, like the grid's sticky label
          const labelOffset = Math.max(
            0,
            Math.min(-item.top, height - item.height, clipHeight - item.height)
          )
          return (
            <PreviewCell
              key={slot.cell.id}
              cell={slot.cell}
              width={layout.columns
                .slice(slot.columnIndex, slot.columnIndex + slot.colSpan)
                .reduce((total, column) => total + column.getSize(), 0)}
              height={height}
              labelOffset={slot.rowSpan > 1 ? labelOffset : 0}
              labelHeight={item.height}
            >
              {defaultCellContent(slot.cell)}
            </PreviewCell>
          )
        })}
      </div>
    ))

  return (
    <div
      aria-hidden
      inert
      dir={grid.getDirection()}
      data-slot="data-grid-drag-preview"
      className="relative h-full text-sm text-foreground"
      style={{ width }}
    >
      <PreviewHeader
        className="h-full rounded-t-md font-medium shadow-md ring-1 ring-border"
        column={header.column}
        width={width}
      >
        {flexRender(header.column.columnDef.header, header.getContext())}
      </PreviewHeader>
      <div
        className="rounded-b-md bg-background shadow-md ring-1 ring-border"
        style={{
          position: "absolute",
          // the header cell's box stops short of its row's bottom border
          top:
            layout.headerHeight *
            (isGroup ? 1 : layout.headerRowCount - header.column.depth),
          insetInlineStart: 0,
          width,
        }}
      >
        {isGroup ? (
          <div
            style={{
              display: "flex",
              height:
                layout.headerHeight *
                (layout.headerRowCount - header.column.depth - 1),
            }}
          >
            {columns.map((column) => {
              const leaf = leafHeaders.get(column.id)
              return (
                <PreviewHeader
                  key={column.id}
                  className="h-full"
                  column={column}
                  width={column.getSize()}
                >
                  {leaf
                    ? flexRender(column.columnDef.header, leaf.getContext())
                    : null}
                </PreviewHeader>
              )
            })}
          </div>
        ) : null}
        <div style={{ position: "relative", height: topHeight }}>
          {renderRows(
            pinnedRows(
              layout.topRows,
              layout.topLayout.starts,
              layout.topLayout.sizes,
              0
            ),
            topHeight
          )}
        </div>
        <div
          style={{
            position: "relative",
            height: centerHeight,
            overflow: "hidden",
          }}
        >
          {renderRows(centerRows, centerHeight)}
        </div>
        <div style={{ position: "relative", height: bottomHeight }}>
          {renderRows(
            pinnedRows(
              layout.bottomRows,
              layout.bottomLayout.starts,
              layout.bottomLayout.sizes,
              layout.topRows.length + layout.rows.length
            ),
            bottomHeight
          )}
        </div>
      </div>
    </div>
  )
}

function PreviewHeader({
  column,
  width,
  className,
  children,
}: {
  column: GridColumn<RowData>
  width: number
  className?: string
  children: ReactNode
}) {
  const align = column.getDataTypeDefinition().align
  return (
    <div
      data-slot="data-grid-drag-preview-header"
      className={cn(
        "flex items-center overflow-hidden border-e border-b border-border bg-muted",
        align === "end" && column.columns.length === 0 && "justify-end",
        className
      )}
      style={{
        flex: "none",
        width,
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        whiteSpace: "nowrap",
      }}
    >
      <span className="truncate">{children}</span>
    </div>
  )
}

export function PreviewCell({
  cell,
  width,
  height,
  labelOffset,
  labelHeight,
  children,
}: {
  cell: GridCell<RowData>
  width: number
  height: number
  labelOffset: number
  labelHeight: number
  children: ReactNode
}) {
  const { column } = cell
  const findMatch = useFindMatch(cell)
  const inRange = cell.table.getHasCellRange() && cell.getIsSelected()
  const align = column.getDataTypeDefinition().align
  const wraps = column.getWrapsText()
  const style: CSSProperties = {
    flex: "none",
    alignSelf: "flex-start",
    width,
    height,
    boxSizing: "border-box",
    paddingInline: cellPaddingInline,
    whiteSpace: wraps ? "normal" : "nowrap",
    overflowWrap: wraps ? "anywhere" : undefined,
    overflow: "hidden",
  }
  return (
    <div
      data-slot="data-grid-drag-preview-cell"
      data-find-match={findMatch}
      data-in-range={inRange || undefined}
      className={cn(
        "border-b border-border bg-background",
        "data-[find-match=active]:bg-(--data-grid-find-active) data-[find-match=match]:bg-(--data-grid-find-match)",
        inRange &&
          "bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-background))]",
        align === "end" && "text-end tabular-nums",
        wraps && "py-2"
      )}
      style={style}
    >
      <div
        className={cn(
          "flex items-center",
          align === "end" && "justify-end",
          wraps && "items-start"
        )}
        style={{
          height: labelOffset || height !== labelHeight ? labelHeight : "100%",
          marginTop: labelOffset,
        }}
      >
        {children}
      </div>
    </div>
  )
}
