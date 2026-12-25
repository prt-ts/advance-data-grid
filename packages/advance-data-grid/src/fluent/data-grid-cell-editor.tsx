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
import { useEffect, useLayoutEffect, useRef } from "react"

import type { GridCell } from "@/headless/features"
import { resolveCellEditor } from "@/fluent/data-grid-cell-editors"
import { DataGridEditorIcon } from "@/fluent/data-grid-editor-icon"
import { focusEditor, useCellEditor } from "@/shared/use-cell-editor"

export interface DataGridCellEditorProps<TData extends RowData = RowData> {
  cell: GridCell<TData>
}

// Fluent's focus manager must not act on Tab: the editor keeps it in the popup
const ownTabKey = JSON.stringify({
  focusable: { ignoreKeydown: { Tab: true } },
})

const useStyles = makeStyles({
  editor: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    minWidth: 0,
    height: "100%",
  },
  behindPopup: { overflow: "hidden", outlineStyle: "none" },
  value: { flexGrow: 1, minWidth: 0 },
  popup: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    boxSizing: "border-box",
    outlineStyle: "none",
    padding: tokens.spacingVerticalS,
  },
})

/** The editing cell's Cell Editor, in the cell or in a popup under it. */
export function DataGridCellEditor<TData extends RowData = RowData>({
  cell,
}: DataGridCellEditorProps<TData>) {
  const styles = useStyles()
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
  const inPopup = editor?.placement === "popup"
  const positioning = useRef<PositioningImperativeRef>(null)

  useLayoutEffect(() => {
    positioning.current?.setTarget(findGridCell())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the cell never changes while it is edited
  }, [inPopup])

  useEffect(() => {
    if (inPopup && popupOpen) focusEditor(popupRef.current)
  }, [inPopup, popupOpen, popupRef])

  if (!editor) return null
  const Editor = editor.component

  return (
    <div
      {...containerProps}
      className={mergeClasses(styles.editor, inPopup && styles.behindPopup)}
    >
      {inPopup ? (
        <>
          <span className={styles.value} style={valueStyle}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </span>
          <DataGridEditorIcon icon={icon} />
          <Popover
            // Row Editing Mode: only the active cell's popup opens
            open={popupOpen}
            unstable_disableAutoFocus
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
              role="dialog"
              // a click between the controls keeps focus in the popup
              tabIndex={-1}
              data-tabster={ownTabKey}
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
