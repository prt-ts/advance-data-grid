"use client"

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import {
  Fragment,
  memo,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import { getGridRowModel, type GridRowModel } from "@/headless/grid-row-model"
import type { DataGridEmptyReason } from "@/headless/loading-skeleton-feature"
import {
  placeRows,
  type PlacedRow,
  type RowPlacement,
} from "@/headless/row-placement"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import { getColumnWindow, type ColumnWindow } from "@/shared/column-window"
import {
  RowPositionContext,
  RowLookContext,
  SpanIndexContext,
  groupRowZIndex,
  stickyRowZIndex,
  useGridContext,
  useLayoutContext,
  type AnyDataGrid,
  type RowPosition,
} from "@/shared/data-grid-context"
import { rowDragId, RowDragContext } from "@/shared/data-grid-dnd"
import { getRowDragShift, useRowGlide } from "@/shared/data-grid-motion"
import { useScrollSkeleton } from "@/shared/scroll-skeleton"
import type { DataGridEmptyStateContext } from "@/shared/empty-state"

export interface FailedRows {
  startRow: number
  endRow: number
  ariaRowIndex: number
  stickyTop: number
}

/** The visual parts of a body. Define once per UI: a new object redraws every row. */
export interface DataGridBodyParts {
  row: (row: GridRow<RowData>) => ReactNode
  detailRow: (row: GridRow<RowData>) => ReactNode
  skeletonRow: ReactNode
  emptyState: (reason: DataGridEmptyReason, children: ReactNode) => ReactNode
  rowsError: (failed: FailedRows) => ReactNode
  /** Opaque, as other rows scroll under them. */
  pinnedRowsClassName: string
  stickyRowClassName: string
  /** Its text color draws the skeleton seen while a fast scroll runs ahead of the rows. */
  scrollSkeletonClassName: string
}

export interface DataGridBodyRowsProps<TData extends RowData> extends Omit<
  ComponentProps<"div">,
  "children" | "role" | "ref"
> {
  bodyRef?: Ref<HTMLDivElement>
  parts: DataGridBodyParts
  children?: (row: GridRow<TData>) => ReactNode
  emptyState?: (context: DataGridEmptyStateContext<TData>) => ReactNode
  detailRow?: (row: GridRow<TData>) => ReactNode
  grandTotalRow: ReactNode
  cellMenu: ReactNode
}

/** Places the rendered rows, pinned rows, Detail Rows and messages, drawn with `parts`. */
export function DataGridBodyRows<TData extends RowData>({
  bodyRef,
  parts,
  children,
  emptyState,
  detailRow,
  grandTotalRow: grandTotalSlot,
  cellMenu,
  style,
  ...props
}: DataGridBodyRowsProps<TData>) {
  const grid = useGridContext("DataGridBody") as unknown as DataGridInstance<
    TData,
    unknown
  >
  const render = (children ?? parts.row) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const placed = placeRows(layout)
  const columnWindow = getColumnWindow(layout)
  const scrollSkeleton = useScrollSkeleton(
    grid as unknown as AnyDataGrid,
    layout as unknown as DataGridVirtualizer<RowData>,
    placed.center as unknown as PlacedRow[],
    columnWindow
  )
  const columnSizes = renderedColumnSizes(columnWindow, layout.columns)
  const renderDetail = grid.getHasDetailRows()
    ? ((detailRow ?? parts.detailRow) as RowSlotProps["render"])
    : undefined
  // Group Rows redraw when grouping or the chosen Aggregations change
  const grouping = `${grid.atoms.grouping.get().join("\n")}\0${JSON.stringify(grid.atoms.columnAggregation.get())}`
  const rowModel = getGridRowModel(grid)
  const emptyReason = grid.getEmptyReason()
  const topHeight = layout.topLayout.height
  const bottomHeight = layout.bottomLayout.height
  const bodyHeight = layout.totalHeight - layout.headerBlockHeight
  const { grandTotal } = layout
  const spanIndex =
    grid.getCellSpanIndex() as unknown as RowPosition["spanIndex"]
  const spanLayout =
    layout.measureRows && Object.keys(spanIndex.rowSpans).length > 0
      ? layout.totalHeight
      : 0

  const slotProps = {
    parts,
    grouping,
    render,
    columns: layout.columns,
    columnWindow,
    columnSizes,
    spanLayout,
  }
  const pinnedRows = (rows: PlacedRow[]) =>
    rows.map(({ key, row, placement }) => (
      <RowSlot
        key={key}
        row={row}
        expanded={row?.getIsExpanded() ?? false}
        selected={row?.getIsSelected() ?? false}
        placement={placement}
        {...slotProps}
      />
    ))
  const grandTotalRow = (position: "top" | "bottom") =>
    placed.grandTotal && grandTotal?.position === position ? (
      <RowPositionContext.Provider
        value={{
          ...placed.grandTotal,
          ...columnWindow,
          columns: layout.columns,
          spanIndex,
        }}
      >
        {grandTotalSlot}
      </RowPositionContext.Provider>
    ) : null
  // The sticky row is in flow after a spacer, as only then it can stick.
  const { sticky } = placed
  const stickyOffset = sticky ? sticky.start - layout.insets.top : 0
  const canDragRows = useContext(RowDragContext).enabled
  const rowIds = useMemo(
    () => (canDragRows ? layout.rows.map((row) => rowDragId(row.id)) : []),
    [canDragRows, layout.rows]
  )

  return (
    <SpanIndexContext.Provider value={spanIndex}>
      <div
        ref={bodyRef}
        role="rowgroup"
        data-slot="data-grid-body"
        style={{ height: bodyHeight, isolation: "isolate", ...style }}
        {...props}
      >
        {layout.loading || !emptyReason
          ? null
          : parts.emptyState(
              emptyReason,
              emptyState?.({
                reason: emptyReason,
                grid,
                clearFilters: () => grid.clearAllFilters(),
              })
            )}
        {placed.center.length > 0 ? (
          <>
            <div
              aria-hidden
              data-slot="data-grid-scroll-skeleton"
              className={parts.scrollSkeletonClassName}
              style={scrollSkeleton.skeleton}
            />
            {/* keeps the skeleton from showing through the rendered rows */}
            <div
              aria-hidden
              data-slot="data-grid-scroll-skeleton-cover"
              className={parts.stickyRowClassName}
              style={scrollSkeleton.cover}
            />
          </>
        ) : null}
        {cellMenu}
        {layout.topRows.length > 0 || grandTotal?.position === "top" ? (
          <div
            data-slot="data-grid-pinned-rows"
            data-position="top"
            className={parts.pinnedRowsClassName}
            style={{
              position: "sticky",
              top: layout.headerBlockHeight,
              zIndex: stickyRowZIndex + 1,
              height: topHeight,
            }}
          >
            {pinnedRows(placed.top)}
            {grandTotalRow("top")}
          </div>
        ) : null}
        {sticky ? <div aria-hidden style={{ height: stickyOffset }} /> : null}
        <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
          {placed.center.map(({ key, row, placement }) => {
            const { index } = placement
            if (!row && !layout.loading) {
              const missing = index >= layout.rows.length
              if (missing || rowModel.getRowState(index) === "failed") {
                return null
              }
            }
            const detailOpen = Boolean(
              renderDetail && row?.getIsDetailRowOpen()
            )
            return (
              <RowSlot
                key={key}
                row={row}
                // re-renders the row when it expands or collapses
                expanded={row?.getIsExpanded() ?? false}
                selected={row?.getIsSelected() ?? false}
                placement={placement}
                renderDetail={row ? renderDetail : undefined}
                detailOpen={detailOpen}
                groupMeasureElement={layout.rowVirtualizer.measureElement}
                autoHeight={layout.measureRows}
                viewportWidth={detailOpen ? layout.viewportWidth : 0}
                {...slotProps}
              />
            )
          })}
        </SortableContext>
        {failedBlocks(rowModel, layout.virtualRows).map(
          ([startRow, endRow]) => (
            <Fragment key={`failed-${startRow}`}>
              {parts.rowsError({
                startRow,
                endRow: Math.min(endRow, layout.rows.length),
                ariaRowIndex: placed.getAriaRowIndex(startRow),
                stickyTop: layout.insets.top,
              })}
            </Fragment>
          )
        )}
        {layout.bottomRows.length > 0 || grandTotal?.position === "bottom" ? (
          <>
            <div
              style={{
                height:
                  bodyHeight -
                  topHeight -
                  bottomHeight -
                  stickyOffset -
                  (sticky?.size ?? 0),
              }}
            />
            <div
              data-slot="data-grid-pinned-rows"
              data-position="bottom"
              className={parts.pinnedRowsClassName}
              style={{
                position: "sticky",
                bottom: 0,
                zIndex: stickyRowZIndex + 1,
                height: bottomHeight,
              }}
            >
              {pinnedRows(placed.bottom)}
              {grandTotalRow("bottom")}
            </div>
          </>
        ) : null}
      </div>
    </SpanIndexContext.Provider>
  )
}

// Failed blocks touching the rendered rows, as [startRow, endRow).
function failedBlocks(
  rowModel: Pick<GridRowModel, "getRowState" | "getBlockRange">,
  virtualRows: { index: number }[]
) {
  const blocks: [number, number][] = []
  for (const { index } of virtualRows) {
    if (rowModel.getRowState(index) !== "failed") continue
    const range = rowModel.getBlockRange(index)
    if (blocks.at(-1)?.[0] !== range[0]) blocks.push(range)
  }
  return blocks
}

function renderedColumnSizes(
  window: ColumnWindow,
  columns: GridColumn<RowData>[]
) {
  const sizes: number[] = []
  const at = (index: number) => sizes.push(columns[index]?.getSize() ?? 0)
  for (let i = 0; i < window.startCount; i++) at(i)
  for (let i = window.firstCenter; i <= window.lastCenter; i++) at(i)
  for (let i = columns.length - window.endCount; i < columns.length; i++) at(i)
  return sizes.join()
}

interface RowSlotProps {
  parts: DataGridBodyParts
  /** Undefined draws a Loading Skeleton row. */
  row: GridRow<RowData> | undefined
  placement: RowPlacement
  columns: GridColumn<RowData>[]
  columnWindow: ColumnWindow
  expanded: boolean
  // Busts the memo only; row objects keep identity across selection changes.
  selected: boolean
  // rows keep their identity when grouping changes their cells
  grouping: string
  render: (row: GridRow<RowData>) => ReactNode
  // re-renders the row when a visible column is resized
  columnSizes: string
  // re-renders rows drawing merged cells when measured row heights change
  spanLayout: number
  /** Set in grids with Detail Rows: the row and its open Detail Row are positioned and measured as a group. */
  renderDetail?: (row: GridRow<RowData>) => ReactNode
  detailOpen?: boolean
  groupMeasureElement?: (node: Element | null) => void
  autoHeight?: boolean
  viewportWidth?: number
}

function shallowEqual(a: object, b: object) {
  const keys = Object.keys(a) as (keyof typeof a)[]
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.is(a[key], b[key]))
  )
}

// a scroll places every row anew: compare the values, so only moved rows redraw
function sameSlot(previous: RowSlotProps, next: RowSlotProps) {
  const { placement, columnWindow, ...rest } = previous
  const { placement: nextPlacement, columnWindow: nextWindow, ...now } = next
  return (
    shallowEqual(rest, now) &&
    shallowEqual(placement, nextPlacement) &&
    shallowEqual(columnWindow, nextWindow)
  )
}

const RowSlot = memo(function RowSlot({
  parts,
  row,
  placement,
  columns,
  columnWindow,
  expanded,
  selected,
  grouping,
  render,
  renderDetail,
  detailOpen,
  groupMeasureElement,
  autoHeight,
  viewportWidth,
}: RowSlotProps) {
  const spanIndex = useContext(SpanIndexContext)!
  const { spanRowIndex, stickyTop, stickyBottom } = placement
  const look = useContext(RowLookContext)
  const rowNumber = row?.table.options.rowNumbers
    ? row.getRowNumber()
    : undefined
  // everything the cells show besides their size and place
  const cellsVersion = useMemo(
    () => ({
      row,
      expanded,
      selected,
      grouping,
      render,
      detailOpen,
      columns,
      spanIndex,
      spanRowIndex,
      stickyTop,
      stickyBottom,
      look,
      rowNumber,
    }),
    [
      row,
      expanded,
      selected,
      grouping,
      render,
      detailOpen,
      columns,
      spanIndex,
      spanRowIndex,
      stickyTop,
      stickyBottom,
      look,
      rowNumber,
    ]
  )
  const position: RowPosition = {
    ...placement,
    ...columnWindow,
    columns,
    spanIndex,
    cellsVersion,
  }
  const hasGroup = placement.groupHeight !== undefined
  if (!row || !(renderDetail || hasGroup)) {
    return (
      <RowPositionContext.Provider value={position}>
        {row ? render(row) : parts.skeletonRow}
      </RowPositionContext.Provider>
    )
  }
  return (
    <RowGroup
      stickyClassName={parts.stickyRowClassName}
      row={row}
      placement={placement}
      measureElement={
        renderDetail ? groupMeasureElement : placement.measureElement
      }
    >
      <RowPositionContext.Provider
        value={{
          ...position,
          start: 0,
          size: placement.rowHeight,
          measureElement: undefined,
          inDetailGroup: true,
          autoHeight,
          viewportWidth,
        }}
      >
        {render(row)}
        {detailOpen ? renderDetail?.(row) : null}
      </RowPositionContext.Provider>
    </RowGroup>
  )
}, sameSlot)

const isStuckInGroup = (element: HTMLElement) => element.offsetTop > 0

function RowGroup({
  row,
  placement,
  measureElement,
  stickyClassName,
  children,
}: {
  row: GridRow<RowData>
  placement: RowPlacement
  measureElement?: (node: Element | null) => void
  stickyClassName: string
  children: ReactNode
}) {
  const { index, start, size, rowHeight, stickyTop, stickyBottom } = placement
  const { groupHeight, groupTop, groupLevel = 0 } = placement
  const hasGroup = groupHeight !== undefined
  const rowDrag = useContext(RowDragContext)
  const element = useRef<HTMLDivElement | null>(null)
  const sticky = stickyBottom !== undefined
  const [ownHeight, setOwnHeight] = useState(rowHeight)
  useLayoutEffect(() => {
    const row = element.current?.firstElementChild as HTMLElement | null
    if (sticky && row) setOwnHeight(row.offsetHeight)
  }, [sticky, size, rowHeight])
  // An open Detail Row scrolls away past the edge; its row, sticky inside the group, stays.
  const detailHeight = size - ownHeight
  const [setGlideRef, glideTransform] = useRowGlide(
    start,
    getRowDragShift(rowDrag, row, index, placement.getRowsHeight),
    true,
    hasGroup && !sticky ? isStuckInGroup : undefined
  )
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node
      setGlideRef(node)
      measureElement?.(node)
    },
    [setGlideRef, measureElement]
  )
  const place: CSSProperties = sticky
    ? {
        position: "sticky",
        top: stickyTop - detailHeight,
        bottom: stickyBottom - detailHeight,
        zIndex: stickyRowZIndex,
      }
    : hasGroup
      ? {
          position: groupTop === undefined ? "relative" : "sticky",
          top: groupTop,
          zIndex:
            groupTop === undefined ? undefined : groupRowZIndex(groupLevel),
        }
      : // top, not transform: keeps pinned and merged cells in one stacking context
        { position: "absolute", top: start }
  const content = (
    <div
      ref={ref}
      data-index={index}
      data-slot="data-grid-row-group"
      className={sticky || groupTop !== undefined ? stickyClassName : undefined}
      style={{
        ...place,
        insetInlineStart: 0,
        minWidth: "100%",
        transform: glideTransform,
      }}
    >
      {children}
    </div>
  )
  if (!hasGroup) return content
  // As tall as the group, so the browser holds its row at the top only while the group is in view.
  return (
    <div
      data-slot="data-grid-group-area"
      style={
        sticky
          ? { display: "contents" }
          : {
              position: "absolute",
              top: start,
              height: groupHeight,
              insetInlineStart: 0,
              minWidth: "100%",
            }
      }
    >
      {content}
    </div>
  )
}
