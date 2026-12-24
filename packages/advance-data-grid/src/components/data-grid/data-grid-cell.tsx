"use client"

import { flexRender, type RowData } from "@tanstack/react-table"
import {
  useContext,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import type { GridCell } from "@/headless/features"
import { useCellFlash } from "@/headless/use-cell-flash"
import {
  CellSpanContext,
  cellPaddingInline,
  ColumnDragContext,
  stripeClass,
  useColumnIndex,
  useColumnStripe,
  useGridContext,
} from "@/components/data-grid/data-grid-context"
import { useIsTabStop } from "@/components/data-grid/data-grid-focus"
import { useFindMatch } from "@/components/data-grid/data-grid-find"
import {
  pinnedColumnEdge,
  pinnedColumnStyle,
  pinnedEdgeClass,
} from "@/components/data-grid/column-window"
import { DataGridRowExpander } from "@/components/data-grid/data-grid-row-expander"
import { useColumnGlide } from "@/components/data-grid/data-grid-motion"
import { DataGridCellEditor } from "@/components/data-grid/data-grid-cell-editor"
import {
  getToggleCellEditor,
  ToggleCellEditor,
} from "@/components/data-grid/data-grid-cell-editors"
import {
  CellRangeOutline,
  isCellControl,
  useCellRangeState,
} from "@/components/data-grid/data-grid-cell-range"
import {
  FillHandle,
  FillPreviewOutline,
  useFillHandleState,
} from "@/components/data-grid/data-grid-fill-handle"
import { sharedSubscribe } from "@/lib/shared-subscribe"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridCellProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"div">, "role"> {
  cell: GridCell<TData>
}

const formatCount = (
  count: number,
  grid: { getLocale: () => string | undefined }
) => new Intl.NumberFormat(grid.getLocale()).format(count)

/** What a cell shows without custom children: the column's `cell` (or `aggregatedCell`) plus group and tree expanders. */
export function defaultCellContent<TData extends RowData>(
  cell: GridCell<TData>,
  content: ReactNode = flexRender(cell.column.columnDef.cell, cell.getContext())
): ReactNode {
  if (cell.getIsGrouped()) {
    return (
      <DataGridRowExpander row={cell.row} indent={0}>
        {content}
        {cell.row.getGroupChildCount() > 0 ? (
          <>
            {" "}
            <span
              data-slot="data-grid-group-count"
              className="text-muted-foreground tabular-nums"
            >
              ({formatCount(cell.row.getGroupChildCount(), cell.table)})
            </span>
          </>
        ) : null}
      </DataGridRowExpander>
    )
  }
  if (cell.getIsAggregated()) {
    return flexRender(cell.column.columnDef.aggregatedCell, cell.getContext())
  }
  if (cell.getIsPlaceholder() || cell.row.getIsGrouped()) return null
  if (cell.getIsTreeCell() || cell.getIsDetailToggleCell()) {
    return <DataGridRowExpander row={cell.row}>{content}</DataGridRowExpander>
  }
  return content
}

export const DataGridCell = forwardRef(function DataGridCell<
  TData extends RowData = RowData,
>({
  cell,
  className,
  style,
  children,
  ref,
  onFocus,
  onDoubleClick,
  onMouseDown,
  onMouseEnter,
  ...props
}: DataGridCellProps<TData>) {
  const grid = useGridContext("DataGridCell")
  const columnIndex = useColumnIndex("DataGridCell")
  const striped = useColumnStripe(columnIndex)
  const { focus, isTabStop } = useIsTabStop(cell.id)
  const editing = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "editingCell", "editingRow"),
    () => cell.getIsEditing(),
    () => cell.getIsEditing()
  )
  const subscribeDraft = sharedSubscribe(grid.atoms, "editDraft")
  const draftStatus = () =>
    cell.getIsValidating()
      ? "validating"
      : (cell.getValidationError() ?? (cell.getIsDirty() ? "dirty" : ""))
  const status = useSyncExternalStore(subscribeDraft, draftStatus, draftStatus)
  const saveError = useSyncExternalStore(
    subscribeDraft,
    () => cell.getSaveError(),
    () => cell.getSaveError()
  )
  const dirty = status !== ""
  const validating = status === "validating"
  const error = cell.getValidationError()
  const text = grid.getText()
  const description = [
    saveError !== undefined && text.cellSaveFailed({ error: saveError }),
    error,
    validating && text.validatingCell,
    dirty && saveError === undefined && text.dirtyCell,
  ]
    .filter(Boolean)
    .join(", ")
  const span = useContext(CellSpanContext)
  const spansRows = !!span && span.rowSpan > 1
  const element = useRef<HTMLDivElement>(null)
  const pointerFocus = useRef(false)
  useImperativeHandle(ref, () => element.current!, [])
  useCellFlash(cell, element)
  const findMatch = useFindMatch(cell)
  const range = useCellRangeState(grid, cell)
  const fill = useFillHandleState(grid, cell)
  const fillHandle = fill.handle && !editing
  const { column } = cell
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const toggle = editing ? undefined : getToggleCellEditor(cell)
  const formulaError = editing ? undefined : cell.getFormulaError()
  const wraps = column.getWrapsText()
  const inner = editing
    ? defaultCellContent(cell, <DataGridCellEditor cell={cell} />)
    : children !== undefined
      ? children
      : toggle
        ? defaultCellContent(
            cell,
            <ToggleCellEditor cell={cell} editor={toggle} />
          )
        : defaultCellContent(cell)
  const dragged = useContext(ColumnDragContext)?.has(column.id) === true
  const [setGlideRef, glideTransform] = useColumnGlide(column.id)

  // returns no cleanup function: React 18 warns about one and never calls it
  const cellRef = useCallback(
    (node: HTMLDivElement | null) => {
      const previous = element.current
      element.current = node
      setGlideRef(node)
      if (!node && previous?.contains(document.activeElement)) focus.holdFocus()
    },
    [focus, setGlideRef]
  )

  useLayoutEffect(() => {
    const node = element.current
    if (!isTabStop || !focus.isActive() || !node) return
    if (!node.contains(document.activeElement)) {
      node.focus({ preventScroll: true })
    }
  }, [focus, isTabStop])

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event)
    // a click already set the selection (controlled state may not be back yet)
    if (pointerFocus.current) return
    if (!isTabStop && !cell.getIsFocused()) {
      grid.setFocusedCell(cell.row.id, cell.column.id)
    }
  }

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event)
    const node = event.currentTarget
    if (editing) {
      // an open Cell Editor keeps the pointer; elsewhere in the editing row's cell, a press opens its editor
      if (
        cell.table.options.editMode === "row" &&
        event.button === 0 &&
        !isCellControl(event.target as Element, node)
      ) {
        event.preventDefault()
        grid.setFocusedCell(cell.row.id, column.id)
        grid.setEditingCell({ rowId: cell.row.id, columnId: column.id })
      }
      return
    }
    if (event.defaultPrevented || event.button !== 0 || !cell.getCanSelect()) {
      return
    }
    if (isCellControl(event.target as Element, node)) return
    const { options } = cell.table
    const extending =
      options.enableCellRangeSelection !== false &&
      !!options.isCellRangeSelectionEvent?.(event)
    cell.getSelectionStartHandler()(event)
    // no text selection while dragging; focus stays on the Focused Cell
    event.preventDefault()
    focus.setActive(true)
    if (!extending) {
      pointerFocus.current = true
      node.focus({ preventScroll: true })
      pointerFocus.current = false
      return
    }
    const root = node.closest<HTMLElement>('[data-slot="data-grid"]')
    if (root && !root.contains(document.activeElement)) {
      const tabStop = root.querySelector<HTMLElement>(
        '[role="gridcell"][tabindex="0"]'
      )
      ;(tabStop ?? root).focus({ preventScroll: true })
    }
  }

  const handleMouseEnter = (event: MouseEvent<HTMLDivElement>) => {
    onMouseEnter?.(event)
    cell.getSelectionExtendHandler()(event)
  }

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    onDoubleClick?.(event)
    if (!event.defaultPrevented && !editing && !toggle) cell.startEditing()
  }

  return (
    <div
      ref={cellRef}
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-rowspan={spansRows ? span.rowSpan : undefined}
      aria-colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
      aria-selected={range ? true : undefined}
      tabIndex={isTabStop ? 0 : -1}
      data-slot="data-grid-cell"
      data-merged={span ? "" : undefined}
      data-find-match={findMatch}
      data-editing={editing || undefined}
      data-formula-error={formulaError?.code}
      data-dirty={dirty || undefined}
      data-save-error={saveError !== undefined || undefined}
      data-invalid={error !== undefined || undefined}
      data-validating={validating || undefined}
      aria-invalid={error !== undefined || saveError !== undefined || undefined}
      aria-busy={validating || undefined}
      aria-description={description || undefined}
      title={saveError ?? error ?? formulaError?.message}
      data-column-id={column.id}
      data-row-id={cell.row.id}
      data-dragging={dragged || undefined}
      data-pinned={pinned || undefined}
      data-striped={striped}
      data-pinned-edge={pinnedColumnEdge(column)}
      className={cn(
        "flex items-center overflow-hidden focus:outline-2 focus:-outline-offset-2 focus:outline-primary",
        error !== undefined &&
          "outline-2 -outline-offset-2 outline-destructive focus:outline-destructive",
        editing && "outline-2 -outline-offset-2 outline-primary",
        formulaError && "text-destructive",
        saveError !== undefined &&
          !editing &&
          "outline-1 -outline-offset-1 outline-destructive",
        align === "end" && "justify-end text-end tabular-nums",
        wraps && "items-start py-2",
        pinned &&
          "bg-background group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-background))] group-data-[selected]/row:bg-[color-mix(in_oklab,var(--color-primary)_9%,var(--color-background))]",
        pinned &&
          "group-data-striped/row:[background-image:linear-gradient(var(--data-grid-stripe),var(--data-grid-stripe))]",
        stripeClass,
        spansRows && "items-start border-b border-border bg-background",
        "data-[find-match=active]:bg-(--data-grid-find-active) data-[find-match=match]:bg-(--data-grid-find-match)",
        dragged && "opacity-50",
        pinnedEdgeClass,
        className
      )}
      style={{
        flex: "none",
        width: span?.width ?? column.getSize(),
        boxSizing: "border-box",
        paddingInline: cellPaddingInline,
        whiteSpace: wraps ? "normal" : "nowrap",
        overflowWrap: wraps ? "anywhere" : undefined,
        ...(spansRows && {
          height: span.height,
          // takes no height in its row, so measured rows ignore it
          alignSelf: "flex-start",
          marginBottom: -span.height,
          // clip, not hidden: hidden would stop the label sticking under the header
          overflow: "clip",
          position: "relative",
          zIndex: 1,
        }),
        ...pinnedColumnStyle(column),
        ...(spansRows && pinned && { zIndex: 3 }),
        transform: glideTransform,
        ...((range || dirty || fillHandle || fill.preview) &&
          !pinned &&
          !spansRows && { position: "relative" }),
        ...style,
      }}
      onFocus={handleFocus}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      {...props}
    >
      {dirty ? (
        <span
          aria-hidden
          data-slot="data-grid-dirty-mark"
          className="pointer-events-none absolute start-0 top-0 size-2 bg-(--data-grid-dirty) [clip-path:polygon(0_0,100%_0,0_100%)] rtl:[clip-path:polygon(0_0,100%_0,100%_100%)]"
        />
      ) : null}
      {error !== undefined || validating ? (
        <span
          aria-hidden
          data-slot="data-grid-validation-mark"
          className={cn(
            "pointer-events-none absolute end-0 top-0 size-2",
            validating
              ? "m-0.5 animate-spin rounded-full border border-muted-foreground border-t-transparent"
              : "bg-destructive [clip-path:polygon(0_0,100%_0,100%_100%)] rtl:[clip-path:polygon(0_0,100%_0,0_100%)]"
          )}
        />
      ) : null}
      {range ? (
        <CellRangeOutline edges={range} rtl={grid.getDirection() === "rtl"} />
      ) : null}
      {fill.preview ? <FillPreviewOutline edges={fill.preview} /> : null}
      {fillHandle ? <FillHandle grid={grid} /> : null}
      {spansRows ? (
        <div
          data-slot="data-grid-cell-content"
          className="flex items-center"
          style={{
            position: "sticky",
            top: span.stickyTop,
            height: span.rowHeight,
          }}
        >
          {inner}
        </div>
      ) : (
        inner
      )}
    </div>
  )
})
