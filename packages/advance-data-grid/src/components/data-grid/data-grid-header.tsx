"use client"

import { SortableContext } from "@dnd-kit/sortable"
import { flexRender, type RowData } from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import type { ComponentProps, CSSProperties, ReactNode } from "react"

import type { GridHeader } from "@/headless/features"
import { cellEdgeClass } from "@/components/data-grid/data-grid-classes"
import {
  DataGridColumnMenu,
  DataGridColumnMenuButton,
} from "@/components/data-grid/data-grid-column-menu"
import { DataGridColumnResizeHandle } from "@/components/data-grid/data-grid-column-resize-handle"
import { DataGridFilterRow } from "@/components/data-grid/data-grid-filter-row"
import { DataGridHeaderFilter } from "@/components/data-grid/data-grid-header-filter"
import { useDataGridHeader } from "@/shared/use-data-grid-header"
import {
  useColumnGroupHeaderCell,
  useLeafHeaderCell,
} from "@/shared/use-header-cell"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridHeaderProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (header: GridHeader<TData>) => ReactNode
  /** The column menu; default `<DataGridColumnMenu />`, `null` for none. */
  columnMenu?: ReactNode
  /** Drawn under the column headers when the grid's `enableFilterRow` is on; default `<DataGridFilterRow />`. */
  filterRow?: ReactNode
}

const renderHeaderCell = (header: GridHeader<RowData>) => (
  <DataGridHeaderCell header={header} />
)

export const DataGridHeader = forwardRef(function DataGridHeader<
  TData extends RowData = RowData,
>({
  children,
  columnMenu = <DataGridColumnMenu />,
  filterRow = <DataGridFilterRow />,
  className,
  style,
  ...props
}: DataGridHeaderProps<TData>) {
  const { headerProps, sortable, rows, hasFilterRow } = useDataGridHeader({
    renderCell: (children ?? renderHeaderCell) as typeof renderHeaderCell,
    style,
  })
  return (
    <div
      {...headerProps}
      className={cn("bg-muted font-medium", className)}
      {...props}
    >
      <SortableContext {...sortable}>
        {rows.map(({ key, rowProps, cells }) => (
          <div key={key} {...rowProps} className="border-b border-border">
            {cells}
          </div>
        ))}
      </SortableContext>
      {hasFilterRow ? filterRow : null}
      {columnMenu}
    </div>
  )
})

export interface DataGridHeaderCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  header: GridHeader<TData>
}

export const DataGridHeaderCell = forwardRef(function DataGridHeaderCell<
  TData extends RowData = RowData,
>(props: DataGridHeaderCellProps<TData>) {
  return props.header.column.columns.length > 0 ? (
    <ColumnGroupHeaderCell {...props} />
  ) : (
    <LeafHeaderCell {...props} />
  )
})

// a layer over the background, which pinned headers need opaque
const selectedClass =
  "bg-linear-to-r from-primary/15 to-primary/15 text-foreground"
const clickSelectsClass = "cursor-pointer select-none"

const ColumnGroupHeaderCell = forwardRef(function ColumnGroupHeaderCell<
  TData extends RowData,
>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onMouseDown,
  onClick,
  ref,
  ...props
}: DataGridHeaderCellProps<TData>) {
  const {
    cellProps,
    labelId,
    collapsed,
    toggleProps,
    dragging,
    pinned,
    selected,
    clickSelects,
    dropIndicatorStyle,
  } = useColumnGroupHeaderCell({
    header,
    hasChildren: Boolean(children),
    style,
    onKeyDown,
    onMouseDown,
    onClick,
    ref,
  })
  const Chevron = collapsed ? ChevronRight : ChevronLeft

  return (
    <div
      {...cellProps}
      className={cn(
        "flex items-center overflow-hidden border-e border-border focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        dragging && "opacity-50",
        pinned && "bg-muted",
        selected && selectedClass,
        clickSelects && clickSelectsClass,
        cellEdgeClass,
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          <span id={labelId} className="min-w-0 flex-1 truncate">
            {flexRender(header.column.columnDef.header, header.getContext())}
          </span>
          {toggleProps ? (
            <button
              {...toggleProps}
              className="flex size-6 flex-none cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Chevron className="size-4 rtl:rotate-180" />
            </button>
          ) : null}
        </>
      )}
      {dropIndicatorStyle ? <DropIndicator style={dropIndicatorStyle} /> : null}
    </div>
  )
})

const LeafHeaderCell = forwardRef(function LeafHeaderCell<
  TData extends RowData,
>({
  header,
  className,
  style,
  children,
  onKeyDown,
  onContextMenu,
  onMouseDown,
  onClick,
  ref,
  ...props
}: DataGridHeaderCellProps<TData>) {
  const {
    cellProps,
    labelId,
    align,
    sorted,
    sortIndex,
    labelSortProps,
    sortButtonProps,
    hasFilter,
    hasMenuButton,
    dragging,
    overlaps,
    selected,
    clickSelects,
    dropIndicatorStyle,
  } = useLeafHeaderCell({
    header,
    hasChildren: children !== undefined,
    style,
    onKeyDown,
    onContextMenu,
    onMouseDown,
    onClick,
    ref,
  })
  const label = header.isPlaceholder
    ? null
    : flexRender(header.column.columnDef.header, header.getContext())
  const sortIndicator = sorted ? (
    <SortIndicator direction={sorted} index={sortIndex} />
  ) : null

  return (
    <div
      {...cellProps}
      className={cn(
        "group/header flex items-center gap-1 overflow-hidden focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        align === "end" && "justify-end text-end",
        dragging && "opacity-50",
        overlaps && "bg-muted",
        selected && selectedClass,
        clickSelects && clickSelectsClass,
        cellEdgeClass,
        className
      )}
      {...props}
    >
      <span id={labelId} style={{ display: "contents" }}>
        {children ??
          (labelSortProps ? (
            <button
              {...labelSortProps}
              className={cn(
                "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary",
                align === "end" && "flex-row-reverse"
              )}
            >
              <span className="truncate">{label}</span>
              {sortIndicator}
            </button>
          ) : (
            <span className="min-w-0 flex-1 truncate">{label}</span>
          ))}
      </span>
      {sortButtonProps ? (
        <button
          {...sortButtonProps}
          className={cn(
            "h-6 min-w-6 flex-none cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
            // takes no room from the label until it is wanted
            sorted
              ? "flex"
              : "hidden group-focus-within/header:flex group-hover/header:flex pointer-coarse:flex"
          )}
        >
          {sortIndicator ?? <ArrowUpDown aria-hidden className="size-3.5" />}
        </button>
      ) : null}
      {hasFilter ? (
        <DataGridHeaderFilter
          header={header}
          className="opacity-0 group-focus-within/header:opacity-100 group-hover/header:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 data-filtered:opacity-100 pointer-coarse:opacity-100"
        />
      ) : null}
      {hasMenuButton ? <DataGridColumnMenuButton header={header} /> : null}
      {dropIndicatorStyle ? <DropIndicator style={dropIndicatorStyle} /> : null}
      <DataGridColumnResizeHandle header={header} />
    </div>
  )
})

function SortIndicator({
  direction,
  index,
}: {
  direction: "asc" | "desc"
  index: number | undefined
}) {
  const Arrow = direction === "asc" ? ArrowUp : ArrowDown
  return (
    <span
      aria-hidden
      data-slot="data-grid-sort-indicator"
      data-direction={direction}
      className="flex flex-none items-center text-muted-foreground"
    >
      <Arrow className="size-3.5" />
      {index === undefined ? null : (
        <span className="text-xs tabular-nums">{index}</span>
      )}
    </span>
  )
}

function DropIndicator({ style }: { style: CSSProperties }) {
  return (
    <span
      aria-hidden
      data-slot="data-grid-drop-indicator"
      className="bg-primary"
      style={style}
    />
  )
}
