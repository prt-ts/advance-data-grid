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
  type FocusEvent,
  type KeyboardEvent,
} from "react"
import { flushSync } from "react-dom"

import type {
  CellEditor,
  CellEditorProps,
  CellEditorSaveOptions,
} from "@/headless/cell-editing-feature"
import type { GridCell } from "@/headless/features"
import { sameValue } from "@/headless/same-value"
import { columnLabel } from "@/shared/column-label"
import { useGridContext } from "@/shared/data-grid-context"
import { FocusContext } from "@/shared/data-grid-focus"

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

const isActive = (
  state: { rowId: string; columnId: string } | null,
  cell: GridCell<RowData>
) => state?.rowId === cell.row.id && state.columnId === cell.column.id

/** The editing cell's Cell Editor, with Excel's keys: Enter/Tab save and move, Escape cancels, leaving saves. */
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
  if (active !== wasActive) {
    setWasActive(active)
    if (wasActive && editor?.placement === "popup") {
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

  // Tab moves between the row's editable cells
  const moveInRow = (move: "next" | "previous") => {
    commit()
    const cells = cell.row
      .getVisibleCells()
      .filter((c) => (c as unknown as GridCell<RowData>).getCanEdit())
    const index = cells.findIndex((c) => c.column.id === cell.column.id)
    const target = cells[index + (move === "next" ? 1 : -1)]
    if (!target) return
    grid.setFocusedCell(cell.row.id, target.column.id)
    grid.setEditingCell({ rowId: cell.row.id, columnId: target.column.id })
    focus?.reveal()
  }

  const handleRowKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      cancelRow()
    } else if (
      event.key === "Enter" &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault()
      saveRow()
    } else if (event.key === "Tab") {
      event.preventDefault()
      moveInRow(event.shiftKey ? "previous" : "next")
    }
  }

  const finish = (
    save: boolean,
    options: CellEditorSaveOptions = {},
    keepFocus = true
  ) => {
    if (!session.close()) return
    // Focus the cell before the editor unmounts, so keys stay in the Grid.
    if (keepFocus) {
      gridCell()?.focus({ preventScroll: true })
    }
    if (save) {
      grid.saveEdit("value" in options ? options.value : session.getValue())
    } else {
      grid.cancelEdit()
    }
    if (options.move) focus?.navigate(options.move)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    if (rowMode) return handleRowKeyDown(event)
    if (event.key === "Escape") {
      event.preventDefault()
      finish(false)
    } else if (
      event.key === "Enter" &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault()
      finish(true, { move: event.shiftKey ? "up" : "down" })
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
      } else commit()
    },
    cancel: () => (rowMode ? cancelRow() : finish(false)),
  }

  return {
    /** Set on the element inside the cell, around the editor. */
    containerProps: {
      ref: container,
      "data-slot": "data-grid-cell-editor",
      "data-placement": editor?.placement === "popup" ? "popup" : undefined,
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
    findGridCell: gridCell,
    /** The user closed the popup: Escape cancels, anything else saves; only a press elsewhere moves focus. */
    closePopup: (reason: "escape" | "outside" | "other") => {
      if (rowMode) {
        if (reason === "escape") cancelRow()
        else commit()
      } else if (reason === "escape") finish(false)
      else finish(true, {}, reason !== "outside")
    },
  }
}
