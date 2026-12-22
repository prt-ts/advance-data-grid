"use client"

import { Subscribe, type RowData } from "@tanstack/react-table"
import {
  use,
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
import { RowDragContext } from "@/components/data-grid/data-grid-dnd"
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
  const leveled = row.table.getIsTreeData() || row.table.getIsRowGrouping()
  const cells = row.getAllCellsByColumnId()
  const measureElement = position.measureElement
  const rowRef = useMergedRef(ref, measureElement)
  const selectable = row.getCanSelect()
  const rowDrag = use(RowDragContext)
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
          aria-expanded={row.getCanExpand() ? row.getIsExpanded() : undefined}
          aria-selected={selectable ? selected : undefined}
          data-selected={selected ? "" : undefined}
          data-index={measureElement ? position.index : undefined}
          data-slot="data-grid-row"
          data-dragging={rowDrag.activeRowId === row.id || undefined}
          data-drop-position={dropPosition}
          className={cn(
            "group/row border-b border-border hover:bg-muted/50 data-selected:bg-muted",
            rowDrag.activeRowId === row.id && "opacity-50",
            className
          )}
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            insetInlineStart: 0,
            minWidth: "100%",
            height: measureElement ? undefined : position.size,
            minHeight: measureElement ? position.minHeight : undefined,
            transform: `translateY(${position.start}px)`,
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
          {dropPosition ? (
            <span
              aria-hidden
              data-slot="data-grid-drop-indicator"
              className="bg-primary"
              style={{
                position: "absolute",
                insetInline: 0,
                height: 2,
                zIndex: 2,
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
