import type { CellData, RowData } from "@tanstack/react-table"
import type { ComponentType, ReactNode } from "react"

import type { GridCellEditorProps } from "@/headless/cell-editing-feature"

export type AnyEditorProps = GridCellEditorProps<RowData, CellData>

type EditorPart =
  | "inlineInput"
  | "inlineRow"
  | "affix"
  | "colourSwatch"
  | "rating"
  | "ratingStar"
  | "textarea"
  | "field"
  | "hint"
  | "status"
  | "calendar"
  | "calendarHeader"
  | "monthButton"
  | "monthName"
  | "calendarTable"
  | "weekday"
  | "day"
  | "dayButton"
  | "timeList"
  | "timeOption"
  | "optionList"
  | "option"
  | "clearOption"
  | "tagBox"
  | "tag"
  | "tagRemove"
  | "tagInput"

interface ToggleProps {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/** What a UI brings to the built-in Cell Editors: class names, icons and toggles. */
export interface CellEditorParts {
  useClasses: () => Record<EditorPart, string>
  Checkbox: ComponentType<ToggleProps>
  Switch: ComponentType<ToggleProps>
  Star: ComponentType<{ filled: boolean }>
  PreviousMonth: ComponentType<{ rtl: boolean }>
  NextMonth: ComponentType<{ rtl: boolean }>
  Selected: ComponentType<{ visible: boolean }>
  RemoveTag: ComponentType
  /** Before "Clear selection", where the options have their tick. */
  Clear: ComponentType
  /** Shown in the cell beside the value of a popup editor. */
  icons: Record<"options" | "date" | "time" | "longText", ReactNode>
}

// A stable ref callback, so it focuses only on mount.
export const focusAtEnd = (
  field: HTMLInputElement | HTMLTextAreaElement | null
) => {
  if (!field || field === document.activeElement) return
  field.focus({ preventScroll: true })
  field.setSelectionRange(field.value.length, field.value.length)
}

export function editorPlaceholder(cell: AnyEditorProps["cell"]) {
  const { editorPlaceholder } = cell.column.columnDef
  return typeof editorPlaceholder === "function"
    ? editorPlaceholder(cell)
    : editorPlaceholder
}
