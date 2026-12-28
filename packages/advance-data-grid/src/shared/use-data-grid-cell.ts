"use client"

import type { RowData } from "@tanstack/react-table"
import {
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
} from "react"

import type { GridCell } from "@/headless/features"
import { useCellFlash } from "@/headless/use-cell-flash"
import {
  isCellControl,
  isFromPopup,
  useCellRangeState,
} from "@/shared/cell-range"
import { getCellToggle } from "@/shared/cell-toggle"
import { pinnedColumnEdge, pinnedColumnStyle } from "@/shared/column-window"
import { getHeldGroup } from "@/shared/data-grid-cell-drag"
import {
  cellPaddingInline,
  CellSpanContext,
  ColumnDragContext,
  InRowContext,
  RowLookContext,
  useColumnIndex,
  useColumnStripe,
  useGridContext,
  useCellBorder,
} from "@/shared/data-grid-context"
import { isControlColumn, rowDragColumnId } from "@/shared/control-columns"
import { useIsTabStop } from "@/shared/data-grid-focus"
import { useColumnGlide } from "@/shared/data-grid-motion"
import { useFillHandleState } from "@/shared/fill-handle-state"
import { useFindMatch } from "@/shared/use-find-match"
import { sharedSubscribe } from "@/lib/shared-subscribe"

export interface DataGridCellOptions<TData extends RowData> extends Pick<
  ComponentProps<"div">,
  "ref" | "style" | "onFocus" | "onDoubleClick" | "onMouseDown" | "onMouseEnter"
> {
  cell: GridCell<TData>
}

/** A body cell: its place, focus, selection, editing and validation state. */
export function useDataGridCell<TData extends RowData>({
  cell,
  style,
  ref,
  onFocus,
  onDoubleClick,
  onMouseDown,
  onMouseEnter,
}: DataGridCellOptions<TData>) {
  const grid = useGridContext("DataGridCell")
  const columnIndex = useColumnIndex("DataGridCell")
  const bordered = useCellBorder(cell.column)
  const striped = useColumnStripe(columnIndex)
  const { focus, isTabStop } = useIsTabStop(cell.id)
  const editing = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "editingCell", "editingRow"),
    () => cell.getIsEditing(),
    () => cell.getIsEditing()
  )
  // Row Editing Mode: open, while the user is in another cell of the row
  const isEditingAside = () => {
    const at = grid.atoms.editingCell.get()
    return (
      cell.getIsEditing() &&
      (at?.rowId !== cell.row.id || at.columnId !== cell.column.id)
    )
  }
  const editingAside = useSyncExternalStore(
    sharedSubscribe(grid.atoms, "editingCell", "editingRow"),
    isEditingAside,
    isEditingAside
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
  const byRow = useContext(RowLookContext).navigationMode === "row"
  const inRow = useContext(InRowContext)
  const align = column.getDataTypeDefinition().align
  const pinned = column.getIsPinned()
  const toggles = !editing && getCellToggle(cell) !== undefined
  const formulaError = editing ? undefined : cell.getFormulaError()
  const wraps = column.getWrapsText()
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
    focus.setPopupClosed(null)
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
        '[role="gridcell"][data-tab-stop]'
      )
      ;(tabStop ?? root).focus({ preventScroll: true })
    }
  }

  const handleMouseEnter = (event: MouseEvent<HTMLDivElement>) => {
    onMouseEnter?.(event)
    // a drag from the rows below passes over a group held at the top
    const held = getHeldGroup(event.currentTarget)
    if (held && !held.contains(document.activeElement)) return
    cell.getSelectionExtendHandler()(event)
  }

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    onDoubleClick?.(event)
    if (event.defaultPrevented || isFromPopup(event)) return
    if (!editing && !toggles) cell.startEditing()
  }

  const cellProps = {
    ref: cellRef,
    role: "gridcell",
    "aria-colindex": columnIndex + 1,
    "aria-rowspan": spansRows ? span.rowSpan : undefined,
    "aria-colspan": span && span.colSpan > 1 ? span.colSpan : undefined,
    "aria-selected": range ? true : undefined,
    // the Root takes Tab and passes it on
    tabIndex: -1,
    "data-tab-stop": isTabStop || undefined,
    "data-slot": "data-grid-cell",
    "data-merged": span ? "" : undefined,
    "data-find-match": findMatch,
    "data-editing": editing || undefined,
    "data-editing-active": (editing && !editingAside) || undefined,
    "data-formula-error": formulaError?.code,
    "data-dirty": dirty || undefined,
    "data-save-error": saveError !== undefined || undefined,
    "data-invalid": error !== undefined || undefined,
    "data-validating": validating || undefined,
    "aria-invalid": error !== undefined || saveError !== undefined || undefined,
    "aria-busy": validating || undefined,
    "aria-description": description || undefined,
    title: saveError ?? error ?? formulaError?.message,
    "data-column-id": column.id,
    "data-row-id": cell.row.id,
    "data-dragging": dragged || undefined,
    "data-pinned": pinned || undefined,
    "data-striped": striped,
    "data-bordered": bordered,
    "data-pinned-edge": pinnedColumnEdge(column),
    style: {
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
      // a click here is not for the row
      cursor: byRow && isControlColumn(column.id) ? "default" : undefined,
      ...((range || dirty || fillHandle || fill.preview) &&
        !pinned &&
        !spansRows && { position: "relative" }),
      ...style,
    } as CSSProperties,
    onFocus: handleFocus,
    onDoubleClick: handleDoubleClick,
    onMouseDown: handleMouseDown,
    onMouseEnter: handleMouseEnter,
  }

  return {
    cellProps,
    grid,
    align,
    pinned: pinned !== false,
    editing,
    /** Open in the row being edited, but not the cell the user is in. */
    editingAside,
    toggles,
    wraps,
    dirty,
    validating,
    invalid: error !== undefined,
    saveFailed: saveError !== undefined,
    formulaFailed: formulaError !== undefined,
    dragged,
    /** In row navigation the row has the outline, until the user goes into it, and except on a drag handle, which has keys of its own. */
    focusOnRow: byRow && !inRow && column.id !== rowDragColumnId,
    range,
    /** The Cell Range has the strong outline, so the Focused Cell in it gets a quieter one. */
    focusInRange: !!range && !editing && error === undefined,
    fillPreview: fill.preview,
    fillHandle,
    /** Set when the cell spans rows: keeps its label in view while it scrolls. */
    stickyLabelStyle: spansRows
      ? ({
          position: "sticky",
          top: span.stickyTop,
          height: span.rowHeight,
        } satisfies CSSProperties)
      : undefined,
  }
}
