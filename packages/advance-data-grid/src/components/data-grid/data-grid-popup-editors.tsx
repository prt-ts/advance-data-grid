"use client"

import { cellEditorParts } from "@/components/data-grid/data-grid-cell-editor-parts"
import { createPopupCellEditors } from "@/shared/cell-editors/popup"

const editors = createPopupCellEditors(cellEditorParts)

/** Multi-line text in a popup; Alt+Enter adds a line. */
export const longTextCellEditor = editors.longTextCellEditor

/** Date typed in the user's locale or picked from a calendar. */
export const dateCellEditor = editors.dateCellEditor

/** Date and time typed in the user's locale; the calendar picks the day. */
export const dateTimeCellEditor = editors.dateTimeCellEditor

/** Time of day typed in the user's locale or picked from half-hour slots. */
export const timeCellEditor = editors.timeCellEditor
