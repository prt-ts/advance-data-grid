"use client"

import type { CellData, RowData } from "@tanstack/react-table"
import { useEffect, useState, type KeyboardEvent } from "react"

import type {
  CellEditor,
  GridCellEditor,
  GridCellEditorProps,
} from "@/headless/cell-editing-feature"
import type { GridColumn } from "@/headless/features"
import {
  dateCellEditor,
  dateTimeCellEditor,
  longTextCellEditor,
  timeCellEditor,
} from "@/components/data-grid/data-grid-popup-editors"
import {
  multiSelectCellEditor,
  selectCellEditor,
  tagsCellEditor,
} from "@/components/data-grid/data-grid-choice-editors"
import { cn } from "@/lib/utils"

type AnyEditorProps = GridCellEditorProps<RowData, CellData>
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- built-in editors fit every row and value type
type BuiltInCellEditor = GridCellEditor<any, any>

interface InputEditorOptions {
  toText: (value: unknown, locale: string | undefined) => string
  inputMode?: "text" | "decimal"
}

function parseText(props: AnyEditorProps, text: string) {
  const { cell } = props
  const definition = cell.column.getDataTypeDefinition()
  if (!definition.parse) return text
  return definition.parse(text, {
    locale: cell.table.getLocale(),
    formatOptions: cell.column.columnDef.formatOptions,
    text: cell.table.getText(),
  })
}

function createInputEditor({
  toText,
  inputMode = "text",
}: InputEditorOptions): BuiltInCellEditor {
  function InputCellEditor(props: AnyEditorProps) {
    const { value, startKey, label, onValueChange } = props
    const [text, setText] = useState(
      () => startKey ?? toText(value, props.cell.table.getLocale())
    )
    const invalid = parseText(props, text) === undefined

    const report = (next: string) => {
      const parsed = parseText(props, next)
      if (parsed !== undefined) onValueChange(parsed)
    }
    useEffect(() => {
      if (startKey !== undefined) report(startKey)
      // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
    }, [])

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      // An invalid value can't be saved with Enter or Tab.
      if (invalid && (event.key === "Enter" || event.key === "Tab")) {
        event.preventDefault()
      }
    }

    return (
      <input
        ref={(input) => {
          if (!input || input === document.activeElement) return
          input.focus({ preventScroll: true })
          input.setSelectionRange(input.value.length, input.value.length)
        }}
        type="text"
        inputMode={inputMode}
        aria-label={label}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        spellCheck={false}
        value={text}
        data-slot="data-grid-cell-editor-input"
        className={cn(
          "h-full w-full min-w-0 bg-transparent p-0 text-inherit outline-none",
          "[text-align:inherit] aria-invalid:text-destructive"
        )}
        onChange={(event) => {
          setText(event.target.value)
          report(event.target.value)
        }}
        onKeyDown={onKeyDown}
      />
    )
  }
  return { component: InputCellEditor }
}

const editNumberFormats = new Map<string, Intl.NumberFormat>()

function numberToText(value: unknown, locale: string | undefined) {
  if (value === null || value === undefined || value === "") return ""
  const number = Number(value)
  if (Number.isNaN(number)) return String(value)
  const key = locale ?? ""
  let format = editNumberFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      useGrouping: false,
      maximumFractionDigits: 20,
    })
    editNumberFormats.set(key, format)
  }
  return format.format(number)
}

/** One-line text input. */
export const textCellEditor: BuiltInCellEditor = createInputEditor({
  toText: (value) =>
    value === null || value === undefined ? "" : String(value),
})

/** Number input that reads and shows the user's locale ("1234,5" in de-DE). */
export const numberCellEditor: BuiltInCellEditor = createInputEditor({
  toText: numberToText,
  inputMode: "decimal",
})

/** Cell Editors a column or data type can name in `cellEditor`. */
export const builtInCellEditors: Record<string, BuiltInCellEditor> = {
  text: textCellEditor,
  number: numberCellEditor,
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
  const editor = column.getCellEditor()
  if (editor === undefined) return undefined
  const resolved =
    typeof editor === "string"
      ? (builtInCellEditors[editor] ?? textCellEditor)
      : editor
  return resolved as unknown as CellEditor
}
