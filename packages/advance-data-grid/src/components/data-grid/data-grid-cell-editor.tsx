"use client"

import { Popover } from "@base-ui/react/popover"
import {
  flexRender,
  type Cell,
  type CellData,
  type RowData,
  type TableFeatures,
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
  CellEditorProps,
  CellEditorSaveOptions,
} from "@/headless/cell-editing-feature"
import type { GridCell } from "@/headless/features"
import { sameValue } from "@/headless/same-value"
import { useGridContext } from "@/components/data-grid/data-grid-context"
import { FocusContext } from "@/components/data-grid/data-grid-focus"
import { resolveCellEditor } from "@/components/data-grid/data-grid-cell-editors"
import { columnLabel } from "@/components/data-grid/data-grid-header-filter"
import { cn } from "@/lib/utils"

export interface DataGridCellEditorProps<TData extends RowData = RowData> {
  cell: GridCell<TData>
}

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
    const next = event.relatedTarget
    if (event.currentTarget.contains(next) || popup.current?.contains(next)) {
      return
    }
    if (rowMode) commit()
    else finish(true, {}, false)
  }

  if (!editor) return null
  const Editor = editor.component
  const props: CellEditorProps<TableFeatures, RowData> = {
    cell: cell as unknown as Cell<TableFeatures, RowData, CellData>,
    // checkboxes and switches show the value they are given, so they need the current one
    value: (editor.toggle ? cell.getValue() : session.initialValue) as CellData,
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

  const inPopup = editor.placement === "popup"

  return (
    <div
      ref={container}
      data-slot="data-grid-cell-editor"
      data-placement={inPopup ? "popup" : undefined}
      className={cn(
        "flex h-full w-full min-w-0 items-center",
        inPopup && "overflow-hidden"
      )}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      onFocus={() => {
        // a click into another editor of the row makes it the active one
        if (rowMode && !active) {
          grid.setEditingCell({ rowId: cell.row.id, columnId: cell.column.id })
        }
      }}
    >
      {inPopup ? (
        <>
          <span className="truncate">
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </span>
          <Popover.Root
            // Row Editing Mode: only the active cell's popup opens
            open={active}
            modal="trap-focus"
            onOpenChange={(open, details) => {
              if (open) return
              if (rowMode) {
                if (details.reason === "escape-key") cancelRow()
                else commit()
              } else if (details.reason === "escape-key") finish(false)
              else finish(true, {}, details.reason !== "outside-press")
            }}
          >
            <Popover.Portal>
              <Popover.Positioner
                anchor={() =>
                  container.current?.closest('[role="gridcell"]') ?? null
                }
                side="bottom"
                align="start"
                className="isolate z-50"
              >
                <Popover.Popup
                  ref={popup}
                  aria-label={props.label}
                  data-slot="data-grid-cell-editor-popup"
                  finalFocus={false}
                  className={cn(
                    "flex min-w-(--anchor-width) flex-col gap-2 rounded-xl bg-popover p-2 text-sm",
                    "text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-hidden"
                  )}
                  // the cell and Grid under it keep their pointer handlers out of the popup
                  onPointerDown={(event) => event.stopPropagation()}
                  onMouseDown={(event) => event.stopPropagation()}
                  onDoubleClick={(event) => event.stopPropagation()}
                >
                  <Editor {...props} />
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </>
      ) : (
        <Editor {...props} />
      )}
    </div>
  )
}
