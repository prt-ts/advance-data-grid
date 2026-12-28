"use client"

import type {
  Cell,
  CellData,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"
import {
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react"
import { flushSync } from "react-dom"

import type {
  CellEditor,
  CellEditorProps,
  CellEditorSaveOptions,
} from "@/headless/cell-editing-feature"
import type { GridCell } from "@/headless/features"
import type { FocusMove } from "@/headless/keyboard-navigation-feature"
import { sameValue } from "@/headless/same-value"
import { columnLabel } from "@/shared/column-label"
import { useGridContext } from "@/shared/data-grid-context"
import { FocusContext } from "@/shared/data-grid-focus"
import { getEditorIcon } from "@/shared/resolve-cell-editor"

// The edited value between renders; `close` succeeds once.
class EditSession {
  private value: unknown
  private closed = false
  // Row Editing Mode: the value last written to the Draft
  private committed: unknown
  constructor(
    readonly initialValue: unknown,
    readonly startKey: string | undefined
  ) {
    this.value = initialValue
    this.committed = initialValue
  }
  getValue() {
    return this.value
  }
  setValue(value: unknown) {
    this.value = value
  }
  // whether the value moved since it was last written to the Draft
  takeMoved() {
    const moved = !sameValue(this.value, this.committed)
    this.committed = this.value
    return moved
  }
  close() {
    if (this.closed) return false
    this.closed = true
    return true
  }
}

/** Focuses the first control of an editor that didn't focus itself. */
export function focusEditor(node: HTMLElement | null) {
  if (!node || node.contains(document.activeElement)) return
  node.querySelector<HTMLElement>(focusable)?.focus({ preventScroll: true })
}

const focusable =
  "input, textarea, select, button, [contenteditable], [tabindex]"

// focus guards of popup libraries are hidden
const tabStops =
  ":is(a[href], button, input, select, textarea, [contenteditable], [tabindex]):not([disabled], [aria-hidden=true])"

/** Moves focus to the next control of a popup, from the last one to the first. */
function moveFocusInside(popup: HTMLElement, back: boolean) {
  const stops = [...popup.querySelectorAll<HTMLElement>(tabStops)].filter(
    (node) => node.tabIndex >= 0 && node.getClientRects().length > 0
  )
  const index = stops.indexOf(document.activeElement as HTMLElement)
  const next = back
    ? stops.at(index > 0 ? index - 1 : -1)
    : stops[(index + 1) % stops.length]
  next?.focus()
}

const isPlain = (event: KeyboardEvent) =>
  !event.altKey && !event.ctrlKey && !event.metaKey

const isActive = (
  state: { rowId: string; columnId: string } | null,
  cell: GridCell<RowData>
) => state?.rowId === cell.row.id && state.columnId === cell.column.id

/** The editing cell's Cell Editor: Enter and Tab save and move, Escape cancels, leaving saves. A popup keeps Tab, and gives focus back to the cell when it closes. */
export function useCellEditor<TData extends RowData>(
  cell: GridCell<TData>,
  editor: CellEditor | undefined
) {
  const grid = useGridContext("DataGridCellEditor")
  const focus = useContext(FocusContext)
  const container = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const editingCell = grid.atoms.editingCell
  const rowMode = grid.options.editMode === "row"
  const inPopup = editor?.placement === "popup"
  const [session] = useState(() => {
    const state = editingCell.get()
    return new EditSession(
      cell.getIsFormula() ? cell.getFormulaEditText() : cell.getValue(),
      isActive(state, cell as GridCell<RowData>) ? state?.startKey : undefined
    )
  })
  // Row Editing Mode: the cell's value as last stored; a formula's differs from its edit text
  const stored = useRef(cell.getValue() as unknown)
  // the cell the user is typing in; every editor of the row is open in Row Editing Mode
  const active = useSyncExternalStore(
    (listener) => {
      const subscription = editingCell.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => isActive(editingCell.get(), cell as GridCell<RowData>),
    () => false
  )

  // a popup editor unmounts with its popup, so it reopens with what was typed
  const [start, setStart] = useState({
    value: session.initialValue,
    startKey: session.startKey,
  })
  const [wasActive, setWasActive] = useState(active)
  // Row Editing Mode: the popup is closed while its cell stays the active one
  const [closed, setClosed] = useState(false)
  const popupOpen = active && !closed
  const wasOpen = useRef(false)
  if (active !== wasActive) {
    setWasActive(active)
    setClosed(false)
    if (wasActive && inPopup) {
      setStart({ value: session.getValue(), startKey: undefined })
    }
  }

  useLayoutEffect(() => {
    if (active) focusEditor(container.current)
  }, [active])

  const commit = () => {
    if (!session.takeMoved()) return
    const { changes } = grid.applyEditTransaction({
      source: "edit",
      changes: [
        {
          rowId: cell.row.id,
          columnId: cell.column.id,
          oldValue: stored.current,
          newValue: session.getValue(),
        },
      ],
    })
    stored.current = changes[0]?.newValue
  }

  const latestCommit = useRef(commit)
  useLayoutEffect(() => {
    latestCommit.current = commit
  })
  useLayoutEffect(
    () =>
      rowMode ? focus?.addEditor(() => latestCommit.current()) : undefined,
    [rowMode, focus]
  )

  const gridCell = () =>
    container.current?.closest<HTMLElement>('[role="gridcell"]') ?? null

  const saveRow = () => {
    flushSync(commit)
    const node = gridCell()
    const saved = flushSync(() => grid.saveRowEdit())
    if (saved) node?.focus({ preventScroll: true })
  }

  const cancelRow = () => {
    const node = gridCell()
    flushSync(() => grid.cancelRowEdit())
    node?.focus({ preventScroll: true })
  }

  const activate = (columnId: string) => {
    grid.setFocusedCell(cell.row.id, columnId)
    grid.setEditingCell({ rowId: cell.row.id, columnId })
    focus?.reveal()
  }

  // Tab and Enter move between the row's editable cells; false at its end
  const moveInRow = (move: "next" | "previous") => {
    commit()
    const cells = cell.row
      .getVisibleCells()
      .filter((c) => (c as unknown as GridCell<RowData>).getCanEdit())
    const index = cells.findIndex((c) => c.column.id === cell.column.id)
    const target = cells[index + (move === "next" ? 1 : -1)]
    if (target) activate(target.column.id)
    return !!target
  }

  // Enter on the row's last editable cell saves it and goes on in the next row
  const enterInRow = (back: boolean) => {
    if (moveInRow(back ? "previous" : "next") || back) return
    flushSync(commit)
    const node = gridCell()
    const saved = flushSync(() => grid.editNextRow())
    if (!saved) {
      const issue = grid
        .getValidationIssues()
        .find(({ rowId }) => rowId === cell.row.id)
      if (issue) activate(issue.columnId)
    } else if (grid.getEditingRowId() !== undefined) focus?.reveal()
    else node?.focus({ preventScroll: true })
  }

  // Row Editing Mode: closes the popup and stays on its cell
  const closeInRow = (save: boolean, keepFocus = true) => {
    if (closed) return
    if (save) commit()
    else session.setValue(start.value)
    setStart({ value: session.getValue(), startKey: undefined })
    if (keepFocus) container.current?.focus({ preventScroll: true })
    setClosed(true)
  }

  const openInRow = (startKey?: string) => {
    setStart({ value: session.getValue(), startKey })
    setClosed(false)
  }

  // the cell of a closed popup, in a row that is being edited
  const handleClosedKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key } = event
    const typed = key.length === 1 && isPlain(event)
    if (key === "F2" || key === "ArrowDown" || key === " ") openInRow()
    else if (typed) openInRow(key)
    else if (!/^(Arrow|Home|End|Page)/.test(key)) return false
    event.preventDefault()
    return true
  }

  const handleRowKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const fromPopup = inPopup && popupOpen
    if (inPopup && !popupOpen && handleClosedKeyDown(event)) return
    if (event.key === "Escape") {
      event.preventDefault()
      if (fromPopup) closeInRow(false)
      else cancelRow()
    } else if (event.key === "Enter" && !event.altKey) {
      event.preventDefault()
      if (event.ctrlKey || event.metaKey) saveRow()
      else if (fromPopup) closeInRow(true)
      else enterInRow(event.shiftKey)
    } else if (event.key === "Tab") {
      event.preventDefault()
      moveInRow(event.shiftKey ? "previous" : "next")
    }
  }

  const finish = (
    save: boolean,
    options: Omit<CellEditorSaveOptions, "move"> & {
      move?: FocusMove
      toRange?: boolean
    } = {},
    keepFocus = true
  ) => {
    if (!session.close()) return
    // Focus the cell before the editor unmounts, so keys stay in the Grid.
    if (keepFocus) {
      gridCell()?.focus({ preventScroll: true })
    }
    if (save) {
      const value = "value" in options ? options.value : session.getValue()
      if (options.toRange) grid.saveEditToCellRange(value)
      else grid.saveEdit(value)
    } else {
      grid.cancelEdit()
    }
    if (options.move) focus?.navigate(options.move)
    else if (inPopup && keepFocus) {
      focus?.setPopupClosed(cell.id)
      if (save) focus?.reveal()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    if (event.key === "Tab" && inPopup && popupOpen) {
      event.preventDefault()
      if (popup.current) moveFocusInside(popup.current, event.shiftKey)
      return
    }
    if (rowMode) return handleRowKeyDown(event)
    if (event.key === "Escape") {
      event.preventDefault()
      finish(false)
    } else if (event.key === "Enter" && !event.altKey && !isPlain(event)) {
      event.preventDefault()
      finish(true, { toRange: true })
    } else if (event.key === "Enter" && isPlain(event)) {
      event.preventDefault()
      finish(true, inPopup ? {} : { move: grid.getEnterMove(event.shiftKey) })
    } else if (event.key === "Tab") {
      event.preventDefault()
      finish(true, { move: event.shiftKey ? "previous" : "next" })
    }
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (event.currentTarget.contains(next) || popup.current?.contains(next)) {
      return
    }
    if (rowMode) commit()
    else finish(true, {}, false)
  }

  const editorProps: CellEditorProps<TableFeatures, RowData> = {
    cell: cell as unknown as Cell<TableFeatures, RowData, CellData>,
    // checkboxes and switches show the value they are given, so they need the current one
    value: (editor?.toggle ? cell.getValue() : start.value) as CellData,
    startKey: start.startKey,
    label: grid.getText().editCell({ column: columnLabel(cell.column) }),
    active,
    onValueChange: (next) => session.setValue(next),
    save: (options) => {
      if (!rowMode) return finish(true, options)
      if (options && "value" in options) session.setValue(options.value)
      if (options?.move === "next" || options?.move === "previous") {
        moveInRow(options.move)
      } else if (inPopup) closeInRow(true)
      else commit()
    },
    cancel: () => (rowMode ? cancelRow() : finish(false)),
  }

  return {
    /** Set on the element inside the cell, around the editor. */
    containerProps: {
      ref: container,
      "data-slot": "data-grid-cell-editor",
      "data-placement": inPopup ? "popup" : undefined,
      // in a row being edited, it takes the keys while its popup is closed
      ...(rowMode &&
        inPopup && {
          role: "button",
          tabIndex: -1,
          "aria-haspopup": "dialog" as const,
          "aria-expanded": popupOpen,
          "aria-label": editorProps.label,
          onClick: () => {
            if (active && !popupOpen && !wasOpen.current) openInRow()
          },
        }),
      onPointerDownCapture: () => {
        wasOpen.current = popupOpen
      },
      onMouseDownCapture: (event: MouseEvent<HTMLDivElement>) =>
        focus?.markInside(event.nativeEvent),
      onKeyDown: handleKeyDown,
      onBlur: handleBlur,
      onFocus: () => {
        // a click into another editor of the row makes it the active one
        if (rowMode && !active) {
          grid.setEditingCell({ rowId: cell.row.id, columnId: cell.column.id })
        }
      },
    },
    editorProps,
    popupRef: popup,
    popupOpen,
    icon: inPopup && editor ? getEditorIcon(cell.column, editor) : undefined,
    /** Set on the value behind a popup: one line, however the column draws it. */
    valueStyle: {
      display: "-webkit-box",
      WebkitBoxOrient: "vertical",
      WebkitLineClamp: 1,
      maxHeight: grid.getDensityMetrics().rowHeight,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    } satisfies CSSProperties,
    findGridCell: gridCell,
    /** The user closed the popup: Escape cancels, anything else saves; only a press elsewhere moves focus. */
    closePopup: (reason: "escape" | "outside" | "other") => {
      if (rowMode) {
        closeInRow(reason !== "escape", reason !== "outside")
      } else if (reason === "escape") finish(false)
      else finish(true, {}, reason !== "outside")
    },
  }
}
