"use client"

import type { CellData, RowData } from "@tanstack/react-table"
import { useEffect, useId, useState, type KeyboardEvent } from "react"

import type { GridCellEditorProps } from "@/headless/cell-editing-feature"

export type AnyEditorProps = GridCellEditorProps<RowData, CellData>

export const focusAtEnd = (
  field: HTMLInputElement | HTMLTextAreaElement | null
) => {
  if (!field || field === document.activeElement) return
  field.focus({ preventScroll: true })
  field.setSelectionRange(field.value.length, field.value.length)
}

/** Multi-line text; Alt+Enter adds a line. */
export function useLongTextEditor({
  cell,
  value,
  startKey,
  active: editing,
  label,
  onValueChange,
}: AnyEditorProps) {
  const hint = useId()
  const [text, setText] = useState(() =>
    startKey !== undefined
      ? startKey
      : value === null || value === undefined
        ? ""
        : String(value)
  )
  useEffect(() => {
    if (startKey !== undefined) onValueChange(startKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report the starting key once
  }, [])

  const change = (next: string) => {
    setText(next)
    onValueChange(next)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Alt+Enter adds a line, like Excel; Enter still saves.
    if (event.key !== "Enter" || !event.altKey) return
    event.preventDefault()
    const field = event.currentTarget
    field.setRangeText("\n", field.selectionStart, field.selectionEnd, "end")
    change(field.value)
  }

  return {
    textareaProps: {
      ref: editing ? focusAtEnd : undefined,
      "aria-label": label,
      "aria-describedby": hint,
      rows: 4,
      spellCheck: true,
      value: text,
      "data-slot": "data-grid-cell-editor-textarea",
      onKeyDown,
    },
    change,
    hintId: hint,
    hint: cell.table.getText().editNewLineHint,
  }
}
