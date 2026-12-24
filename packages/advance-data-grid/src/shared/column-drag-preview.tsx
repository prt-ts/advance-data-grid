"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import type { ComponentType, CSSProperties, ReactNode } from "react"

import type { GridCell, GridColumn, GridHeader } from "@/headless/features"
import { getRowCellSlots } from "@/headless/merged-cells"
import { placeRows, type PlacedRow } from "@/headless/row-placement"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import {
  cellPaddingInline,
  type AnyDataGrid,
  type RowPosition,
} from "@/shared/data-grid-context"
import { useFindMatch } from "@/shared/use-find-match"
import { inert } from "@/lib/inert"

export interface PreviewHeaderProps {
  column: GridColumn<RowData>
  width: number
  className?: string
  children: ReactNode
}

export interface PreviewCellProps {
  cell: GridCell<RowData>
  width: number
  height: number
  labelOffset: number
  labelHeight: number
  children: ReactNode
}

/** Draws a column preview's parts. */
export interface ColumnDragPreviewParts {
  Header: ComponentType<PreviewHeaderProps>
  Cell: ComponentType<PreviewCellProps>
  cellContent: (cell: GridCell<RowData>) => ReactNode
  className: string
  headerClassName: string
  leafHeaderClassName: string
  bodyClassName: string
}

export interface ColumnDragPreviewProps {
  grid: AnyDataGrid
  layout: DataGridVirtualizer<RowData>
  header: GridHeader<RowData>
  columns: GridColumn<RowData>[]
}

/** Drag preview of a column: its header plus the cells of the rendered rows, clipped like the grid. */
export function ColumnDragPreview({
  grid,
  layout,
  header,
  columns,
  parts,
}: ColumnDragPreviewProps & { parts: ColumnDragPreviewParts }) {
  const { Header: PreviewHeader, Cell: PreviewCell } = parts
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
  const topHeight = layout.topLayout.height
  const bottomHeight = layout.bottomLayout.height
  const centerTop = layout.insets.top
  const centerHeight = Math.max(
    0,
    Math.min(
      clientHeight - bottomHeight,
      layout.totalHeight - bottomHeight - scrollTop
    ) - centerTop
  )

  const placed = placeRows(layout)

  const renderRows = (rows: PlacedRow[], offset: number, clipHeight: number) =>
    rows.map(({ key, row, placement }) => {
      if (!row) return null
      const top = placement.start - offset
      const { rowHeight } = placement
      return (
        <div
          key={key}
          style={{
            position: "absolute",
            top,
            insetInlineStart: 0,
            display: "flex",
            height: rowHeight,
          }}
        >
          {getRowCellSlots({
            row,
            rowIndex: placement.spanRowIndex,
            columns: layout.columns,
            firstColumn: first,
            lastColumn: last,
            isFirstRenderedRow: placement.isFirstRendered,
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
              slot.rowSpan > 1
                ? placement.getRowsHeight(placement.index, slot.rowSpan)
                : rowHeight
            // a merged cell's label stays in view, like the grid's sticky label
            const labelOffset = Math.max(
              0,
              Math.min(-top, height - rowHeight, clipHeight - rowHeight)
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
                labelHeight={rowHeight}
              >
                {parts.cellContent(slot.cell)}
              </PreviewCell>
            )
          })}
        </div>
      )
    })

  return (
    <div
      aria-hidden
      inert={inert}
      dir={grid.getDirection()}
      data-slot="data-grid-drag-preview"
      className={parts.className}
      style={{ position: "relative", height: "100%", width }}
    >
      <PreviewHeader
        className={parts.headerClassName}
        column={header.column}
        width={width}
      >
        {flexRender(header.column.columnDef.header, header.getContext())}
      </PreviewHeader>
      <div
        className={parts.bodyClassName}
        style={{
          position: "absolute",
          // the header cell's box stops short of its row's bottom border
          top: isGroup
            ? layout.headerHeight
            : layout.headerBlockHeight -
              layout.headerHeight * header.column.depth,
          insetInlineStart: 0,
          width,
        }}
      >
        {isGroup ? (
          <div
            style={{
              display: "flex",
              height:
                layout.headerBlockHeight -
                layout.headerHeight * (header.column.depth + 1),
            }}
          >
            {columns.map((column) => {
              const leaf = leafHeaders.get(column.id)
              return (
                <PreviewHeader
                  key={column.id}
                  className={parts.leafHeaderClassName}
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
          {renderRows(placed.top, 0, topHeight)}
        </div>
        <div
          style={{
            position: "relative",
            height: centerHeight,
            overflow: "hidden",
          }}
        >
          {renderRows(placed.center, scrollTop + centerTop, centerHeight)}
        </div>
        <div style={{ position: "relative", height: bottomHeight }}>
          {renderRows(placed.bottom, 0, bottomHeight)}
        </div>
      </div>
    </div>
  )
}

export function previewHeaderStyle(width: number): CSSProperties {
  return {
    flex: "none",
    width,
    boxSizing: "border-box",
    paddingInline: cellPaddingInline,
    whiteSpace: "nowrap",
  }
}

/** A cell of a drag preview: its place and what it shares with the cell in the Grid. */
export function usePreviewCell({
  cell,
  width,
  height,
  labelOffset,
  labelHeight,
}: Omit<PreviewCellProps, "children">) {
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
  return {
    cellProps: {
      "data-slot": "data-grid-drag-preview-cell",
      "data-find-match": findMatch,
      "data-in-range": inRange || undefined,
      style,
    },
    labelStyle: {
      height: labelOffset || height !== labelHeight ? labelHeight : "100%",
      marginTop: labelOffset,
    },
    findMatch,
    inRange,
    align,
    wraps,
  }
}
