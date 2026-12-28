import type {
  Cell,
  Column,
  RowData,
  TableFeatures,
} from "@tanstack/react-table"

import type {
  CellEditor,
  CellEditorOption,
} from "@/headless/cell-editing-feature"
import { formatColumnValue } from "@/headless/column-data-type-feature"
import {
  builtInDataTypes,
  type DataTypeDefinition,
  type FormatOptions,
} from "@/headless/data-types"
import type { DataGridText } from "@/headless/grid-text"
import { sameValue } from "@/headless/same-value"

type AnyColumn = Column<TableFeatures, RowData, unknown>
type AnyCell = Cell<TableFeatures, RowData, unknown>

const builtInListEditors = ["multiSelect", "tags"]

function hasListEditor(column: AnyColumn) {
  const editor = (
    column as { getCellEditor?: () => string | CellEditor | undefined }
  ).getCellEditor?.()
  if (typeof editor !== "string") return editor?.multiple === true
  const { cellEditors } = column.table.options as {
    cellEditors?: Record<string, CellEditor>
  }
  const own = cellEditors?.[editor]
  return own ? own.multiple === true : builtInListEditors.includes(editor)
}

/** Whether the cell holds a list, as multi-select and tags cells do. */
export const isListCell = (cell: AnyCell) =>
  Array.isArray(cell.getValue()) || hasListEditor(cell.column)

/** Whether a value of one cell fits the other: the same data type, and both or neither a list. */
export function isSameKind(a: AnyCell, b: AnyCell) {
  if (a.column.id === b.column.id) return true
  return typeOf(a) === typeOf(b) && isListCell(a) === isListCell(b)
}

interface TypedColumn {
  getDataType?: () => string
  getDataTypeDefinition?: () => DataTypeDefinition
}
const typeOf = ({ column }: AnyCell) => (column as TypedColumn).getDataType?.()
const definitionOf = ({ column }: AnyCell) =>
  (column as TypedColumn).getDataTypeDefinition?.()

const isBuiltIn = (definition: DataTypeDefinition | undefined) =>
  Object.values(builtInDataTypes).some((builtIn) => builtIn === definition)

/** Whether two data types hold the same values: numbers, currencies and percentages do, as do dates with and without a time. */
export const holdSameValues = (
  a: DataTypeDefinition | undefined,
  b: DataTypeDefinition | undefined
) =>
  // a type of the app's own may take only some of them
  a?.exportAs !== undefined &&
  a.exportAs === b?.exportAs &&
  isBuiltIn(a) &&
  isBuiltIn(b)

/** Turns text into the cell's value; `undefined` when it doesn't fit. */
export function parseCellText(cell: AnyCell, text: string): unknown {
  const definition = definitionOf(cell)
  if (isListCell(cell) && (isBuiltIn(definition) || !definition?.parse)) {
    return parseList(cell, text)
  }
  const table = cell.column.table as unknown as {
    getLocale: () => string | undefined
    getText: () => DataGridText
  }
  const { formatOptions } = cell.column.columnDef as {
    formatOptions?: FormatOptions
  }
  return definition?.parse?.(text, {
    locale: table.getLocale(),
    text: table.getText(),
    formatOptions,
  })
}

/** Another cell's value as this cell would hold it; `undefined` when it doesn't fit or changes nothing. */
export function convertValue(cell: AnyCell, source: AnyCell, value: unknown) {
  const sameColumn = cell.column.id === source.column.id
  if (!sameColumn && isListCell(cell) !== isListCell(source)) return undefined
  if (value == null) {
    if (cell.getValue() == null) return undefined
    return isListCell(cell) ? [] : null
  }
  if (sameColumn || typeOf(cell) === typeOf(source)) return value
  // a column without a data type counts as text, and may hold numbers
  if (typeOf(cell) === "text" && typeof cell.getValue() === typeof value) {
    return value
  }
  if (holdSameValues(definitionOf(cell), definitionOf(source))) return value
  return parseCellText(
    cell,
    typeof value === "string"
      ? value
      : formatColumnValue(source.column, source.row, value)
  )
}

/** The cell without a value: an empty list where it holds one, and an unticked checkbox. */
export function getEmptyValue(cell: AnyCell) {
  // a cell without a value stays as it is
  if (cell.getValue() == null) return null
  if (isListCell(cell)) return []
  return definitionOf(cell)?.exportAs === "boolean" ? false : null
}

/** Reads "Online, Retail" as a list; `undefined` when it names something the column doesn't offer. */
function parseList(cell: AnyCell, text: string): unknown[] | undefined {
  const words = text
    .split(/[,\n]/)
    .map((word) => word.trim())
    .filter(Boolean)
  const { editorOptions } = cell.column.columnDef as {
    editorOptions?: readonly CellEditorOption[]
  }
  if (!editorOptions) return [...new Set(words)]
  const names = new Map<string, unknown>()
  for (const option of editorOptions) {
    const { value, label = String(value) } =
      typeof option === "object" ? option : { value: option }
    names.set(String(value).toLowerCase(), value)
    names.set(label.toLowerCase(), value)
  }
  const values = new Set<unknown>()
  for (const word of words) {
    if (!names.has(word.toLowerCase())) return undefined
    values.add(names.get(word.toLowerCase()))
  }
  return [...values]
}

/** `sameValue`, also for lists. */
export const sameCellValue = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((item, i) => sameValue(item, b[i]))
    : sameValue(a, b)
