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
  type FocusEvent,
  type KeyboardEvent,
} from "react"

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

// The edited value between renders; `close` succeeds once.
class EditSession {
  private value: unknown
  private closed = false
  constructor(
    readonly initialValue: unknown,
    readonly startKey: string | undefined
  ) {
    this.value = initialValue
  }
  getValue() {
    return this.value
  }
  setValue(value: unknown) {
    this.value = value
  }
  close() {
    if (this.closed) return false
    this.closed = true
    return true
  }
}

const focusable =
  "input, textarea, select, button, [contenteditable], [tabindex]"

/** The editing cell's Cell Editor, with Excel's keys: Enter/Tab save and move, Escape cancels, leaving saves. */
export function DataGridCellEditor<TData extends RowData = RowData>({
  cell,
}: DataGridCellEditorProps<TData>) {
  const grid = useGridContext("DataGridCellEditor")
  const focus = use(FocusContext)
  const container = useRef<HTMLDivElement>(null)
  const [session] = useState(
    () =>
      new EditSession(
        cell.getIsFormula() ? cell.getFormulaEditText() : cell.getValue(),
        grid.atoms.editingCell.get()?.startKey
      )
  )
  const editor = resolveCellEditor(cell.column)

  useLayoutEffect(() => {
    const node = container.current
    if (!node || node.contains(document.activeElement)) return
    node.querySelector<HTMLElement>(focusable)?.focus({ preventScroll: true })
  }, [])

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
    if (!event.currentTarget.contains(event.relatedTarget)) {
      finish(true, {}, false)
    }
  }

  if (!editor) return null
  const Editor = editor.component
  const props: CellEditorProps<TableFeatures, RowData> = {
    cell: cell as unknown as Cell<TableFeatures, RowData, CellData>,
    value: session.initialValue as CellData,
    startKey: session.startKey,
    label: grid.getText().editCell({ column: columnLabel(cell.column) }),
    onValueChange: (next) => session.setValue(next),
    save: (options) => finish(true, options),
    cancel: () => finish(false),
  }

  return (
    <div
      ref={container}
      data-slot="data-grid-cell-editor"
      className="flex h-full w-full min-w-0 items-center"
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <Editor {...props} />
    </div>
  )
}
