"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  useCallback,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from "react"

import type { GridCell, GridRow } from "@/headless/features"
import {
  ColumnIndexContext,
  useRowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridCell } from "@/components/data-grid/data-grid-cell"
import { renderColumnWindow } from "@/components/data-grid/column-window"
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
  const cells = row.getAllCellsByColumnId()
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
            top: inGroup ? undefined : 0,
            insetInlineStart: inGroup ? undefined : 0,
            minWidth: "100%",
            height: autoHeight ? undefined : position.size,
            minHeight: autoHeight ? position.minHeight : undefined,
            transform: inGroup ? undefined : `translateY(${position.start}px)`,
            ...style,
          }}
          {...props}
        >
          {renderColumnWindow(position, position.columns, (column, index) => {
            const cell = cells[column.id] as GridCell<TData> | undefined
            if (!cell) return null
            return (
              <ColumnIndexContext key={cell.id} value={index}>
                {render(cell)}
              </ColumnIndexContext>
            )
          })}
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
