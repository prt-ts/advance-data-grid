"use client"

import type { RowData } from "@tanstack/react-table"
import {
  memo,
  useContext,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react"

import type { GridCell, GridColumn, GridRow } from "@/headless/features"
import {
  getRowCellSlots,
  type GridCellSpanIndex,
} from "@/headless/merged-cells"
import { renderColumnRanges } from "@/shared/column-window"
import {
  CellSpanContext,
  ColumnIndexContext,
  InRowContext,
  RowLookContext,
  stickyRowZIndex,
  useRowPosition,
  useRowStripe,
} from "@/shared/data-grid-context"
import { RowDragContext } from "@/shared/data-grid-dnd"
import { useIsInRow } from "@/shared/data-grid-focus"
import { getRowDragShift, useRowGlide } from "@/shared/data-grid-motion"
import { handleRowClick } from "@/shared/row-activation"
import { useEditingHeight } from "@/shared/use-editing-height"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { useMergedRef } from "@/lib/use-merged-ref"

type RenderCell = (cell: GridCell<RowData>) => ReactNode

export interface DataGridRowOptions<TData extends RowData> extends Pick<
  ComponentProps<"div">,
  "ref" | "style" | "onClick"
> {
  row: GridRow<TData>
  children?: (cell: GridCell<TData>) => ReactNode
  /** Draws a cell without `children`; must be the same function every time. */
  renderCell: RenderCell
}

// Scrolling sideways redraws the row; the props tell which of its cells changed.
const CellSlot = memo(function CellSlot({
  cell,
  columnIndex,
  render,
}: {
  cell: GridCell<RowData>
  columnIndex: number
  render: RenderCell
  version: object | undefined
  selected: boolean
  width: number
  pinnedPlace: string | undefined
}) {
  return (
    <ColumnIndexContext.Provider value={columnIndex}>
      {render(cell)}
    </ColumnIndexContext.Provider>
  )
})

function pinnedPlace(column: GridColumn<RowData>) {
  const pinned = column.getIsPinned()
  if (!pinned) return undefined
  return `${pinned}:${column.getStart(pinned)}:${column.getAfter(pinned)}`
}

// over the pinned cells, which cover the row's background and outline
const highlightStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: 3,
  pointerEvents: "none",
}

/** A body row: its place, selection and drag state, and its cells. */
export function useDataGridRow<TData extends RowData>({
  row,
  children,
  renderCell,
  style,
  ref,
  onClick,
}: DataGridRowOptions<TData>) {
  const render = (children ?? renderCell) as (
    cell: GridCell<TData>
  ) => ReactNode
  const isSelected = () => row.table.atoms.rowSelection.get()[row.id] === true
  const selected = useSyncExternalStore(
    sharedSubscribe(row.table.atoms, "rowSelection"),
    isSelected,
    isSelected
  )
  const position = useRowPosition("DataGridRow")
  const striped = useRowStripe(position.index)
  const look = useContext(RowLookContext)
  const highlighted = look.highlightRow
  const byRow = look.navigationMode === "row"
  const inRow = useIsInRow(row.id) && byRow
  const clickable =
    byRow && (row.getIsGrouped() ? row.getCanExpand() : look.opensRows)
  const leveled = row.table.getIsTreeData() || row.table.getIsRowGrouping()
  const columns = position.columns as unknown as GridColumn<TData>[]
  const spanIndex = position.spanIndex as unknown as GridCellSpanIndex<TData>
  const widthOf = (first: number, count: number) => {
    let total = 0
    for (let c = first; c < first + count; c++) {
      total += columns[c]?.getSize() ?? 0
    }
    return total
  }
  const measureElement = position.measureElement
  const inGroup = position.inDetailGroup === true
  const rowDrag = useContext(RowDragContext)
  const [setGlideRef, glideTransform] = useRowGlide(
    position.start,
    getRowDragShift(rowDrag, row, position.index, position.getRowsHeight),
    !inGroup
  )
  const sticky = position.stickyBottom !== undefined
  const autoHeight =
    measureElement !== undefined || position.autoHeight === true
  const [editingHeight, setHeightRef] = useEditingHeight(row, autoHeight)
  const rowRef = useMergedRef(ref, measureElement, setGlideRef, setHeightRef)
  const selectable = row.getCanSelect()
  const dropPosition =
    rowDrag.overRowId === row.id ? rowDrag.position : undefined

  const dragging = rowDrag.activeRowId === row.id

  const rowProps = {
    ref: rowRef,
    role: "row",
    "aria-rowindex": position.ariaRowIndex,
    "aria-level": leveled ? row.depth + 1 : undefined,
    // only treegrid rows may carry aria-expanded; Detail Rows in a grid rely on the button's name
    "aria-expanded":
      leveled && row.getCanExpand() ? row.getIsExpanded() : undefined,
    "aria-selected": selectable ? selected : undefined,
    "data-selected": selected ? "" : undefined,
    "data-index": measureElement ? position.index : undefined,
    "data-slot": "data-grid-row",
    "data-striped": striped,
    "data-sticky": sticky || undefined,
    "data-dragging": dragging || undefined,
    "data-drop-position": dropPosition,
    style: {
      display: "flex",
      position: sticky ? "sticky" : inGroup ? "relative" : "absolute",
      // top, not transform: keeps pinned and merged cells in one stacking context
      top: sticky ? position.stickyTop : inGroup ? undefined : position.start,
      // a Detail Row group sticks to the bottom itself
      bottom: inGroup ? undefined : position.stickyBottom,
      zIndex: sticky ? stickyRowZIndex : undefined,
      insetInlineStart: inGroup ? undefined : 0,
      minWidth: "100%",
      height: autoHeight ? undefined : position.size,
      minHeight: autoHeight ? (editingHeight ?? position.minHeight) : undefined,
      transform: glideTransform,
      cursor: clickable ? "pointer" : undefined,
      ...style,
    } as CSSProperties,
    onClick: (event: MouseEvent<HTMLDivElement>) => {
      onClick?.(event)
      handleRowClick(row, event)
    },
  }
  const cells = renderColumnRanges(position, columns.length, (first, last) =>
    getRowCellSlots({
      row,
      rowIndex: position.spanRowIndex,
      columns,
      firstColumn: first,
      lastColumn: last,
      isFirstRenderedRow: position.isFirstRendered,
      spanIndex,
    }).map((slot) => {
      if (slot.kind === "covered") {
        return (
          <div
            key={`covered-${slot.columnIndex}`}
            aria-hidden
            data-slot="data-grid-covered-cell"
            style={{
              flex: "none",
              width: widthOf(slot.columnIndex, 1),
            }}
          />
        )
      }
      const single = slot.rowSpan === 1 && slot.colSpan === 1
      if (single && !children && position.cellsVersion) {
        const cell = slot.cell as unknown as GridCell<RowData>
        return (
          <CellSlot
            key={cell.id}
            cell={cell}
            columnIndex={slot.columnIndex}
            version={position.cellsVersion}
            selected={selected}
            width={cell.column.getSize()}
            pinnedPlace={pinnedPlace(cell.column)}
            render={renderCell}
          />
        )
      }
      const content = (
        <ColumnIndexContext.Provider
          key={slot.cell.id}
          value={slot.columnIndex}
        >
          {render(slot.cell)}
        </ColumnIndexContext.Provider>
      )
      if (single) return content
      return (
        <CellSpanContext.Provider
          key={slot.cell.id}
          value={{
            rowSpan: slot.rowSpan,
            colSpan: slot.colSpan,
            width: widthOf(slot.columnIndex, slot.colSpan),
            height: position.getRowsHeight(position.index, slot.rowSpan),
            rowHeight: position.size,
            stickyTop: position.stickyTop,
          }}
        >
          {content}
        </CellSpanContext.Provider>
      )
    })
  )

  return {
    rowProps,
    cells: <InRowContext.Provider value={inRow}>{cells}</InRowContext.Provider>,
    sticky,
    dragging,
    highlightStyle: highlighted ? highlightStyle : undefined,
    /** Set in row navigation: the outline of the row that has the focus, unless one of its cells has it. */
    focusStyle: byRow && !inRow ? highlightStyle : undefined,
    dropIndicatorStyle: dropPosition
      ? ({
          position: "absolute",
          insetInline: 0,
          height: 2,
          // above the cell scale (merged 1, pinned 2, pinned merged 3)
          zIndex: 3,
          pointerEvents: "none",
          [dropPosition === "after" ? "bottom" : "top"]: -1,
        } as CSSProperties)
      : undefined,
  }
}
