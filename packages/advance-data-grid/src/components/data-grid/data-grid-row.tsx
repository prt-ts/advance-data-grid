"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  memo,
  useContext,
  useRef,
  useCallback,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react"

import type { GridCell, GridColumn, GridRow } from "@/headless/features"
import {
  getRowCellSlots,
  type GridCellSpanIndex,
} from "@/headless/merged-cells"
import {
  CellSpanContext,
  stickyRowZIndex,
  ColumnIndexContext,
  stripeClass,
  useRowPosition,
  useRowStripe,
} from "@/components/data-grid/data-grid-context"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { renderColumnRanges } from "@/components/data-grid/column-window"
import { RowDragContext } from "@/components/data-grid/data-grid-dnd"
import {
  getRowDragShift,
  useRowGlide,
} from "@/components/data-grid/data-grid-motion"
import { cn } from "@/lib/utils"

export interface DataGridRowProps<TData extends RowData = RowData> extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  row: GridRow<TData>
  children?: (cell: GridCell<TData>) => ReactNode
}

// opaque: other rows scroll under it
const stickyRowClass =
  "bg-background shadow-md hover:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))]"

const renderCell = (cell: GridCell<RowData>) => <DataGridCell cell={cell} />

// Scrolling sideways redraws the row; the props tell which of its cells changed.
const CellSlot = memo(function CellSlot({
  cell,
  columnIndex,
}: {
  cell: GridCell<RowData>
  columnIndex: number
  version: object | undefined
  selected: boolean
  width: number
  pinnedPlace: string | undefined
}) {
  return (
    <ColumnIndexContext.Provider value={columnIndex}>
      <DataGridCell cell={cell} />
    </ColumnIndexContext.Provider>
  )
})

function pinnedPlace(column: GridColumn<RowData>) {
  const pinned = column.getIsPinned()
  if (!pinned) return undefined
  return `${pinned}:${column.getStart(pinned)}:${column.getAfter(pinned)}`
}

export function DataGridRow<TData extends RowData = RowData>({
  row,
  children,
  className,
  style,
  ref,
  ...props
}: DataGridRowProps<TData>) {
  const render = (children ?? renderCell) as (
    cell: GridCell<TData>
  ) => ReactNode
  const position = useRowPosition("DataGridRow")
  const striped = useRowStripe(position.index)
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
  const rowRef = useMergedRef(ref, measureElement, setGlideRef)
  const sticky = position.stickyBottom !== undefined
  const autoHeight =
    measureElement !== undefined || position.autoHeight === true
  const selectable = row.getCanSelect()
  const dropPosition =
    rowDrag.overRowId === row.id ? rowDrag.position : undefined

  return (
    <Subscribe
      source={row.table.atoms.rowSelection}
      selector={(selection) => selection[row.id] === true}
    >
      {(selected) => (
        <div
          ref={rowRef}
          role="row"
          aria-rowindex={position.ariaRowIndex}
          aria-level={leveled ? row.depth + 1 : undefined}
          // only treegrid rows may carry aria-expanded; Detail Rows in a grid rely on the button's name
          aria-expanded={
            leveled && row.getCanExpand() ? row.getIsExpanded() : undefined
          }
          aria-selected={selectable ? selected : undefined}
          data-selected={selected ? "" : undefined}
          data-index={measureElement ? position.index : undefined}
          data-slot="data-grid-row"
          data-striped={striped}
          data-sticky={sticky || undefined}
          data-dragging={rowDrag.activeRowId === row.id || undefined}
          data-drop-position={dropPosition}
          // data-[selected], as shadcn's own data-selected variant only matches "true" and loses to hover
          className={cn(
            "group/row border-b border-border hover:bg-muted/50 data-selected:bg-[color-mix(in_oklab,var(--color-primary)_9%,var(--color-background))]",
            stripeClass,
            sticky && stickyRowClass,
            rowDrag.activeRowId === row.id && "opacity-50",
            className
          )}
          style={{
            display: "flex",
            position: sticky ? "sticky" : inGroup ? "relative" : "absolute",
            // top, not transform: keeps pinned and merged cells in one stacking context
            top: sticky
              ? position.stickyTop
              : inGroup
                ? undefined
                : position.start,
            // a Detail Row group sticks to the bottom itself
            bottom: inGroup ? undefined : position.stickyBottom,
            zIndex: sticky ? stickyRowZIndex : undefined,
            insetInlineStart: inGroup ? undefined : 0,
            minWidth: "100%",
            height: autoHeight ? undefined : position.size,
            minHeight: autoHeight ? position.minHeight : undefined,
            transform: glideTransform,
            ...style,
          }}
          {...props}
        >
          {renderColumnRanges(position, columns.length, (first, last) =>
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
                    height: position.getRowsHeight(
                      position.index,
                      slot.rowSpan
                    ),
                    rowHeight: position.size,
                    stickyTop: position.stickyTop,
                  }}
                >
                  {content}
                </CellSpanContext.Provider>
              )
            })
          )}
          {dropPosition ? (
            <span
              aria-hidden
              data-slot="data-grid-drop-indicator"
              className="bg-primary"
              style={{
                position: "absolute",
                insetInline: 0,
                height: 2,
                // above the cell scale (merged 1, pinned 2, pinned merged 3)
                zIndex: 3,
                pointerEvents: "none",
                [dropPosition === "after" ? "bottom" : "top"]: -1,
              }}
            />
          ) : null}
        </div>
      )}
    </Subscribe>
  )
}

function useMergedRef(
  ref: Ref<HTMLDivElement> | undefined,
  measureElement: ((node: Element | null) => void) | undefined,
  setGlideRef: (node: HTMLElement | null) => void
) {
  const cleanup = useRef<(() => void) | undefined>(undefined)
  // returns no cleanup function: React 18 warns about one and never calls it
  return useCallback(
    (node: HTMLDivElement | null) => {
      measureElement?.(node)
      setGlideRef(node)
      if (node) {
        cleanup.current = setRef(ref, node)
      } else if (cleanup.current) {
        cleanup.current()
        cleanup.current = undefined
      } else {
        setRef(ref, null)
      }
    },
    [ref, measureElement, setGlideRef]
  )
}

function setRef(
  ref: Ref<HTMLDivElement> | undefined,
  node: HTMLDivElement | null
): (() => void) | undefined {
  if (typeof ref === "function") return ref(node) || undefined
  if (ref) ref.current = node
}
