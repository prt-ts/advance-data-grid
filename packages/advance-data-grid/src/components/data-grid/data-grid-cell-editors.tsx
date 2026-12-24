"use client"

import type { RowData } from "@tanstack/react-table"

import type { CellEditor } from "@/headless/cell-editing-feature"
import type { GridCell, GridColumn } from "@/headless/features"
import { cellEditorParts } from "@/components/data-grid/data-grid-cell-editor-parts"
import {
  multiSelectCellEditor,
  selectCellEditor,
  tagsCellEditor,
} from "@/components/data-grid/data-grid-choice-editors"
import {
  dateCellEditor,
  dateTimeCellEditor,
  longTextCellEditor,
  timeCellEditor,
} from "@/components/data-grid/data-grid-popup-editors"
import { createInlineCellEditors } from "@/shared/cell-editors/inline"
import { getCellToggle } from "@/shared/cell-toggle"
import {
  resolveCellEditorFrom,
  type BuiltInCellEditor,
} from "@/shared/resolve-cell-editor"

export type { RatingCellEditorOptions } from "@/shared/cell-editors/inline"

const editors = createInlineCellEditors(cellEditorParts)

/** One-line text input. */
export const textCellEditor = editors.textCellEditor

/** Number input that reads and shows the user's locale ("1234,5" in de-DE). */
export const numberCellEditor = editors.numberCellEditor

/** Amount input in the user's locale with the currency's decimals ("1234,50" in de-DE); accepts the symbol or code. */
export const currencyCellEditor = editors.currencyCellEditor

/** Edits the percentage the cell shows: 0.25 reads "25" and typing "12,5" (de-DE) saves 0.125. */
export const percentCellEditor = editors.percentCellEditor

/** A checkbox shown in the cell; Space or a click toggles it without opening an editor. */
export const checkboxCellEditor = editors.checkboxCellEditor

/** A switch shown in the cell; Space or a click toggles it without opening an editor. */
export const switchCellEditor = editors.switchCellEditor

/** Stars from 0 to `max`: arrows, Home/End and digits set the rating, a click on a star saves it. */
export const createRatingCellEditor = editors.createRatingCellEditor

/** Five stars; see `createRatingCellEditor` for another count. */
export const ratingCellEditor = editors.ratingCellEditor

/** Hex colour input with a swatch that opens the browser's colour picker. */
export const colourCellEditor = editors.colourCellEditor

/** Cell Editors a column or data type can name in `cellEditor`. */
export const builtInCellEditors: Record<string, BuiltInCellEditor> = {
  text: textCellEditor,
  number: numberCellEditor,
  currency: currencyCellEditor,
  percent: percentCellEditor,
  checkbox: checkboxCellEditor,
  switch: switchCellEditor,
  rating: ratingCellEditor,
  colour: colourCellEditor,
  color: colourCellEditor,
  longText: longTextCellEditor,
  date: dateCellEditor,
  datetime: dateTimeCellEditor,
  time: timeCellEditor,
  select: selectCellEditor,
  multiSelect: multiSelectCellEditor,
  tags: tagsCellEditor,
}

export function resolveCellEditor<TData extends RowData>(
  column: GridColumn<TData>
): CellEditor | undefined {
  return resolveCellEditorFrom(builtInCellEditors, column)
}

/** The cell's in-place editor (checkbox, switch), when the cell can be edited. */
export function getToggleCellEditor<TData extends RowData>(
  cell: GridCell<TData>
): CellEditor | undefined {
  return getCellToggle(cell) ? resolveCellEditor(cell.column) : undefined
}
