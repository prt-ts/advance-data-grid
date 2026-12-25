"use client"

import { Popover } from "@base-ui/react/popover"
import { flexRender, type RowData } from "@tanstack/react-table"

import type { GridCell } from "@/headless/features"
import { resolveCellEditor } from "@/components/data-grid/data-grid-cell-editors"
import { useCellEditor } from "@/shared/use-cell-editor"
import { DataGridEditorIcon } from "@/components/data-grid/data-grid-editor-icon"
import { cn } from "@/lib/utils"

export interface DataGridCellEditorProps<TData extends RowData = RowData> {
  cell: GridCell<TData>
}

/** The editing cell's Cell Editor, in the cell or in a popup under it. */
export function DataGridCellEditor<TData extends RowData = RowData>({
  cell,
}: DataGridCellEditorProps<TData>) {
  const editor = resolveCellEditor(cell.column)
  const {
    containerProps,
    editorProps,
    popupRef,
    popupOpen,
    icon,
    valueStyle,
    findGridCell,
    closePopup,
  } = useCellEditor(cell, editor)
  if (!editor) return null
  const Editor = editor.component
  const inPopup = editor.placement === "popup"

  return (
    <div
      {...containerProps}
      className={cn(
        "flex h-full w-full min-w-0 items-center",
        inPopup && "overflow-hidden outline-none"
      )}
    >
      {inPopup ? (
        <>
          <span className="min-w-0 flex-1" style={valueStyle}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </span>
          <DataGridEditorIcon icon={icon} />
          <Popover.Root
            // Row Editing Mode: only the active cell's popup opens
            open={popupOpen}
            modal="trap-focus"
            onOpenChange={(open, details) => {
              if (open) return
              const { reason } = details
              closePopup(
                reason === "escape-key"
                  ? "escape"
                  : reason === "outside-press"
                    ? "outside"
                    : "other"
              )
            }}
          >
            <Popover.Portal>
              <Popover.Positioner
                anchor={findGridCell}
                side="bottom"
                align="start"
                className="isolate z-50"
              >
                <Popover.Popup
                  ref={popupRef}
                  aria-label={editorProps.label}
                  data-slot="data-grid-cell-editor-popup"
                  finalFocus={false}
                  className={cn(
                    "flex min-w-(--anchor-width) flex-col gap-2 rounded-lg bg-popover p-2 text-sm",
                    "text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-hidden"
                  )}
                  // the cell and Grid under it keep their pointer handlers out of the popup
                  onPointerDown={(event) => event.stopPropagation()}
                  onMouseDown={(event) => event.stopPropagation()}
                  onDoubleClick={(event) => event.stopPropagation()}
                >
                  <Editor {...editorProps} />
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </>
      ) : (
        <Editor {...editorProps} />
      )}
    </div>
  )
}
