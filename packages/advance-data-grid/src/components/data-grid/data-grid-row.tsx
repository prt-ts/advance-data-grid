"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import {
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
  ColumnIndexContext,
  useRowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { renderColumnRanges } from "@/components/data-grid/column-window"
import { cn } from "@/lib/utils"

export interface DataGridRowProps<TData extends RowData = RowData> extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  row: GridRow<TData>
  children?: (cell: GridCell<TData>) => ReactNode
}

const renderCell = (cell: GridCell<RowData>) => <DataGridCell cell={cell} />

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
  const treeData = row.table.getIsTreeData()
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
  const rowRef = useMergedRef(ref, measureElement)
  const inGroup = position.inDetailGroup === true
  const autoHeight =
    measureElement !== undefined || position.autoHeight === true
  const selectable = row.getCanSelect()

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
          aria-level={treeData ? row.depth + 1 : undefined}
          // only treegrid rows may carry aria-expanded; Detail Rows in a grid rely on the button's name
          aria-expanded={
            treeData && row.getCanExpand() ? row.getIsExpanded() : undefined
          }
          aria-selected={selectable ? selected : undefined}
          data-selected={selected ? "" : undefined}
          data-index={measureElement ? position.index : undefined}
          data-slot="data-grid-row"
          className={cn(
            "group/row border-b border-border hover:bg-muted/50 data-selected:bg-muted",
            className
          )}
          style={{
            display: "flex",
            position: inGroup ? "relative" : "absolute",
            // top, not transform: keeps pinned and merged cells in one stacking context
            top: inGroup ? undefined : position.start,
            insetInlineStart: inGroup ? undefined : 0,
            minWidth: "100%",
            height: autoHeight ? undefined : position.size,
            minHeight: autoHeight ? position.minHeight : undefined,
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
              const content = (
                <ColumnIndexContext key={slot.cell.id} value={slot.columnIndex}>
                  {render(slot.cell)}
                </ColumnIndexContext>
              )
              if (slot.rowSpan === 1 && slot.colSpan === 1) return content
              return (
                <CellSpanContext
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
                </CellSpanContext>
              )
            })
          )}
        </div>
      )}
    </Subscribe>
  )
}

function useMergedRef(
  ref: Ref<HTMLDivElement> | undefined,
  measureElement: ((node: Element | null) => void) | undefined
) {
  return useCallback(
    (node: HTMLDivElement | null) => {
      measureElement?.(node)
      const cleanup = setRef(ref, node)
      return () => {
        measureElement?.(null)
        if (cleanup) cleanup()
        else setRef(ref, null)
      }
    },
    [ref, measureElement]
  )
}

function setRef(
  ref: Ref<HTMLDivElement> | undefined,
  node: HTMLDivElement | null
): (() => void) | undefined {
  if (typeof ref === "function") return ref(node) || undefined
  if (ref) ref.current = node
}
