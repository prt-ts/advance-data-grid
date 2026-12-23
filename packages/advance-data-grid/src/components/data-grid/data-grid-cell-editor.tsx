"use client"

import type {
  Cell,
  CellData,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"
import {
  use,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
} from "react"
import { flushSync } from "react-dom"

import type {
  CellEditorProps,
  CellEditorSaveOptions,
} from "@/headless/cell-editing-feature"
import type { GridCell } from "@/headless/features"
import { useGridContext } from "@/components/data-grid/data-grid-context"
import { FocusContext } from "@/components/data-grid/data-grid-focus"
import { resolveCellEditor } from "@/components/data-grid/data-grid-cell-editors"
import { columnLabel } from "@/components/data-grid/data-grid-header-filter"

export interface DataGridCellEditorProps<TData extends RowData = RowData> {
  cell: GridCell<TData>
}

const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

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
  // the change to write to the Draft, if the value moved since the last one
  takeChange() {
    if (sameValue(this.value, this.committed)) return undefined
    const change = { oldValue: this.committed, newValue: this.value }
    this.committed = this.value
    return change
  }
  close() {
    if (this.closed) return false
    this.closed = true
    return true
  }
}

const focusable =
  "input, textarea, select, button, [contenteditable], [tabindex]"

const isActive = (
  state: { rowId: string; columnId: string } | null,
  cell: GridCell<RowData>
) => state?.rowId === cell.row.id && state.columnId === cell.column.id

/** The editing cell's Cell Editor, with Excel's keys: Enter/Tab save and move, Escape cancels, leaving saves. */
export function DataGridCellEditor<TData extends RowData = RowData>({
  cell,
}: DataGridCellEditorProps<TData>) {
  const grid = useGridContext("DataGridCellEditor")
  const focus = use(FocusContext)
  const container = useRef<HTMLDivElement>(null)
  const editingCell = grid.atoms.editingCell
  const rowMode = grid.options.editMode === "row"
  const [session] = useState(() => {
    const state = editingCell.get()
    return new EditSession(
      cell.getValue(),
      isActive(state, cell as GridCell<RowData>) ? state?.startKey : undefined
    )
  })
  const editor = resolveCellEditor(cell.column)
  // the cell the user is typing in; every editor of the row is open in Row Editing Mode
  const active = useSyncExternalStore(
    (listener) => {
      const subscription = editingCell.subscribe(() => listener())
      return () => subscription.unsubscribe()
    },
    () => isActive(editingCell.get(), cell as GridCell<RowData>),
    () => false
  )

  useLayoutEffect(() => {
    const node = container.current
    if (!active || !node || node.contains(document.activeElement)) return
    node.querySelector<HTMLElement>(focusable)?.focus({ preventScroll: true })
  }, [active])

  const commit = () => {
    const change = session.takeChange()
    if (!change) return
    grid.applyEditTransaction({
      source: "edit",
      changes: [{ rowId: cell.row.id, columnId: cell.column.id, ...change }],
    })
  }

  const gridCell = () =>
    container.current?.closest<HTMLElement>('[role="gridcell"]')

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
      container.current
        ?.closest<HTMLElement>('[role="gridcell"]')
        ?.focus({ preventScroll: true })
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
    if (event.currentTarget.contains(event.relatedTarget)) return
    if (rowMode) commit()
    else finish(true, {}, false)
  }

  if (!editor) return null
  const Editor = editor.component
  const props: CellEditorProps<TableFeatures, RowData> = {
    cell: cell as unknown as Cell<TableFeatures, RowData, CellData>,
    value: session.initialValue as CellData,
    startKey: session.startKey,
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

  return (
    <div
      ref={container}
      data-slot="data-grid-cell-editor"
      className="flex h-full w-full min-w-0 items-center"
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      onFocus={() => {
        // a click into another editor of the row makes it the active one
        if (rowMode && !active) {
          grid.setEditingCell({ rowId: cell.row.id, columnId: cell.column.id })
        }
      }}
    >
      <Editor {...props} />
    </div>
  )
}
