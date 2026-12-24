"use client"

import {
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  tokens,
  type PositioningImperativeRef,
} from "@fluentui/react-components"
import { flexRender, type RowData } from "@tanstack/react-table"
import { useLayoutEffect, useRef } from "react"

import type { GridCell } from "@/headless/features"
import { resolveCellEditor } from "@/fluent/data-grid-cell-editors"
import { useCellEditor } from "@/shared/use-cell-editor"

export interface DataGridCellEditorProps<TData extends RowData = RowData> {
  cell: GridCell<TData>
}

const useStyles = makeStyles({
  editor: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    minWidth: 0,
    height: "100%",
  },
  behindPopup: { overflow: "hidden" },
  value: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  popup: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    boxSizing: "border-box",
    padding: tokens.spacingVerticalS,
  },
})

/** The editing cell's Cell Editor, in the cell or in a popup under it. */
export function DataGridCellEditor<TData extends RowData = RowData>({
  cell,
}: DataGridCellEditorProps<TData>) {
  const styles = useStyles()
  const editor = resolveCellEditor(cell.column)
  const { containerProps, editorProps, popupRef, findGridCell, closePopup } =
    useCellEditor(cell, editor)
  const inPopup = editor?.placement === "popup"
  const positioning = useRef<PositioningImperativeRef>(null)

  useLayoutEffect(() => {
    positioning.current?.setTarget(findGridCell())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the cell never changes while it is edited
  }, [inPopup])

  if (!editor) return null
  const Editor = editor.component

  return (
    <div
      {...containerProps}
      className={mergeClasses(styles.editor, inPopup && styles.behindPopup)}
    >
      {inPopup ? (
        <>
          <span className={styles.value}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </span>
          <Popover
            // Row Editing Mode: only the active cell's popup opens
            open={editorProps.active}
            positioning={{
              position: "below",
              align: "start",
              positioningRef: positioning,
            }}
            onOpenChange={(event, { open }) => {
              if (open) return
              const { nativeEvent } = event as { nativeEvent?: Event }
              const composing =
                nativeEvent instanceof KeyboardEvent && nativeEvent.isComposing
              if (composing) return
              closePopup(event.type === "keydown" ? "escape" : "outside")
            }}
          >
            <PopoverSurface
              ref={popupRef}
              // not trapFocus: that hides the Grid from screen readers, and Tab already saves
              role="dialog"
              aria-label={editorProps.label}
              data-slot="data-grid-cell-editor-popup"
              className={styles.popup}
              style={{ minWidth: cell.column.getSize() }}
              // the cell and Grid under it keep their pointer handlers out of the popup
              onPointerDown={(event) => event.stopPropagation()}
              onMouseDown={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
            >
              <Editor {...editorProps} />
            </PopoverSurface>
          </Popover>
        </>
      ) : (
        <Editor {...editorProps} />
      )}
    </div>
  )
}
