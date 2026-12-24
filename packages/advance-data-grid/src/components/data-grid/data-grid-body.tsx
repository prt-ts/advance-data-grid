"use client"

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import type { RowData } from "@tanstack/react-table"
import {
  memo,
  useContext,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"

import type { DataGridInstance, GridColumn, GridRow } from "@/headless/features"
import { getGridRowModel, type GridRowModel } from "@/headless/grid-row-model"
import {
  placeRows,
  type PlacedRow,
  type RowPlacement,
} from "@/headless/row-placement"
import {
  RowPositionContext,
  SpanIndexContext,
  stickyRowZIndex,
  useGridContext,
  useLayoutContext,
  type RowPosition,
} from "@/components/data-grid/data-grid-context"
import { DataGridRow } from "@/components/data-grid/data-grid-row"
import { DataGridDetailRow } from "@/components/data-grid/data-grid-detail-row"
import { DataGridGrandTotalRow } from "@/components/data-grid/data-grid-grand-total-row"
import { DataGridSkeletonRow } from "@/components/data-grid/data-grid-skeleton"
import { DataGridRowsError } from "@/components/data-grid/data-grid-rows-error"
import {
  renderEmptyState,
  type DataGridEmptyStateContext,
} from "@/components/data-grid/data-grid-empty-state"
import {
  getColumnWindow,
  type ColumnWindow,
} from "@/components/data-grid/column-window"
import { rowDragId, RowDragContext } from "@/components/data-grid/data-grid-dnd"
import { DataGridCellMenu } from "@/components/data-grid/data-grid-cell-menu"
import {
  getRowDragShift,
  useRowGlide,
} from "@/components/data-grid/data-grid-motion"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridBodyProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "children" | "role"> {
  children?: (row: GridRow<TData>) => ReactNode
  /** Replaces the message shown when there are no rows or no rows match the filters. */
  emptyState?: (context: DataGridEmptyStateContext<TData>) => ReactNode
  /** Renders an open Detail Row; defaults to `<DataGridDetailRow row={row} />`. */
  detailRow?: (row: GridRow<TData>) => ReactNode
  /** Replaces the grand-total row (shown with the `grandTotalRow` option); defaults to `<DataGridGrandTotalRow />`. */
  grandTotalRow?: ReactNode
  /** The cell right-click menu; default `<DataGridCellMenu />`, `null` for the browser's menu. */
  cellMenu?: ReactNode
}

const renderRow = (row: GridRow<RowData>) => <DataGridRow row={row} />
const renderDetailRow = (row: GridRow<RowData>) => (
  <DataGridDetailRow row={row} />
)

export const DataGridBody = forwardRef(function DataGridBody<
  TData extends RowData = RowData,
>({
  children,
  emptyState,
  detailRow,
  grandTotalRow: grandTotalSlot = <DataGridGrandTotalRow />,
  cellMenu = <DataGridCellMenu />,
  style,
  ...props
}: DataGridBodyProps<TData>) {
  const grid = useGridContext("DataGridBody") as unknown as DataGridInstance<
    TData,
    unknown
  >
  const render = (children ?? renderRow) as RowSlotProps["render"]
  const layout = useLayoutContext("DataGridBody")
  const placed = placeRows(layout)
  const columnWindow = getColumnWindow(layout)
  const columnSizes = renderedColumnSizes(columnWindow, layout.columns)
  const renderDetail = grid.getHasDetailRows()
    ? ((detailRow ?? renderDetailRow) as RowSlotProps["render"])
    : undefined
  // Group Rows redraw when grouping or the chosen Aggregations change
  const grouping = `${grid.atoms.grouping.get().join("\n")}\0${JSON.stringify(grid.atoms.columnAggregation.get())}`
  const rowModel = getGridRowModel(grid)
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
        role="rowgroup"
        data-slot="data-grid-body"
        style={{ height: bodyHeight, isolation: "isolate", ...style }}
        {...props}
      >
        {layout.loading ? null : renderEmptyState(grid, emptyState)}
        {cellMenu}
        {layout.topRows.length > 0 || grandTotal?.position === "top" ? (
          <div
            data-slot="data-grid-pinned-rows"
            data-position="top"
            className="bg-background shadow-sm"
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
            <DataGridRowsError
              key={`failed-${startRow}`}
              startRow={startRow}
              endRow={Math.min(endRow, layout.rows.length)}
              ariaRowIndex={placed.getAriaRowIndex(startRow)}
              stickyTop={layout.insets.top}
            />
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
              className="bg-background shadow-sm"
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
})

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
    ]
  )
  const position: RowPosition = {
    ...placement,
    ...columnWindow,
    columns,
    spanIndex,
    cellsVersion,
  }
  if (!row || !renderDetail) {
    return (
      <RowPositionContext.Provider value={position}>
        {row ? render(row) : <DataGridSkeletonRow />}
      </RowPositionContext.Provider>
    )
  }
  return (
    <RowGroup
      row={row}
      placement={placement}
      measureElement={groupMeasureElement}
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
        {detailOpen ? renderDetail(row) : null}
      </RowPositionContext.Provider>
    </RowGroup>
  )
}, sameSlot)

function RowGroup({
  row,
  placement,
  measureElement,
  children,
}: {
  row: GridRow<RowData>
  placement: RowPlacement
  measureElement?: (node: Element | null) => void
  children: ReactNode
}) {
  const { index, start, size, rowHeight, stickyTop, stickyBottom } = placement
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
    true
  )
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node
      setGlideRef(node)
      measureElement?.(node)
    },
    [setGlideRef, measureElement]
  )
  return (
    <div
      ref={ref}
      data-index={index}
      data-slot="data-grid-row-group"
      className={sticky ? "bg-background" : undefined}
      style={{
        position: sticky ? "sticky" : "absolute",
        // top, not transform: keeps pinned and merged cells in one stacking context
        top: sticky ? stickyTop - detailHeight : start,
        bottom: sticky ? stickyBottom - detailHeight : undefined,
        zIndex: sticky ? stickyRowZIndex : undefined,
        insetInlineStart: 0,
        minWidth: "100%",
        transform: glideTransform,
      }}
    >
      {children}
    </div>
  )
}
