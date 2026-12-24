"use client"

import { cellEditorParts } from "@/components/data-grid/data-grid-cell-editor-parts"
import { createChoiceCellEditors } from "@/shared/cell-editors/choice"

export type {
  AsyncPickerCellEditorOptions,
  AsyncPickerLoadContext,
} from "@/shared/cell-editors/choice"

const editors = createChoiceCellEditors(cellEditorParts)

/** Picks one value from the column's `editorOptions`. */
export const selectCellEditor = editors.selectCellEditor

/** Ticks any number of values from the column's `editorOptions`; saves them as an array. */
export const multiSelectCellEditor = editors.multiSelectCellEditor

/** A search-as-you-type picker that loads its options, e.g. from a server. */
export const createAsyncPickerCellEditor = editors.createAsyncPickerCellEditor

/** Free-text tags saved as an array of strings: Enter adds one, Backspace removes one. */
export const tagsCellEditor = editors.tagsCellEditor
