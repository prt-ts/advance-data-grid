import {
  assignTableAPIs,
  type Cell,
  type CellSelectionBounds,
  type CellSelectionState,
  type Column,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type {
  CellChange,
  EditTransaction,
} from "@/headless/cell-editing-feature"
import type {
  CellMenuContext,
  CellMenuItem,
  CellMenuItemProvider,
} from "@/headless/cell-menu-feature"
import type { DataTypeDefinition, FormatOptions } from "@/headless/data-types"
import type { DataGridText } from "@/headless/grid-text"

/** What a copy or cut puts on the clipboard. */
export interface ClipboardData {
  /** Tab-separated rows, as Excel and Google Sheets write them. */
  text: string
  html: string
}

export interface CopyOptions {
  /** Writes the column headers as the first row; the `copyHeaders` option when omitted. */
  includeHeaders?: boolean
}

/** A pasted cell that kept its value: its text didn't convert, or the cell can't be edited. */
export interface PasteRejection {
  rowId: string
  columnId: string
  text: string
  reason: "invalid" | "readOnly"
}

export interface PasteResult {
  /** The Edit Transaction the paste made; undefined when nothing changed. */
  transaction: EditTransaction | undefined
  rejected: PasteRejection[]
}

export interface TableOptions_Clipboard {
  /** Copies the column headers as the first row. Off by default. */
  copyHeaders?: boolean
  /** Receives the pasted cells that kept their value. */
  onPasteRejected?: (rejected: PasteRejection[]) => void
}

export interface Table_Clipboard {
  /** Copies the Cell Range (or the Focused Cell). */
  copyCellRange: (options?: CopyOptions) => ClipboardData | undefined
  /** Copies like `copyCellRange`; the source cells are cleared when this text is pasted in the Grid. */
  cutCellRange: (options?: CopyOptions) => ClipboardData | undefined
  /** Forgets a pending cut, so pasting it no longer clears the source. */
  cancelCut: () => void
  getHasPendingCut: () => boolean
  /** Pastes tab-separated text at the Cell Range as one Edit Transaction (source `paste`, or `cut`). */
  pasteText: (text: string) => PasteResult
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    clipboardFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    clipboardFeature: TableOptions_Clipboard
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    clipboardFeature: Table_Clipboard
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyRow = Row<TableFeatures, RowData>
type AnyColumn = Column<TableFeatures, RowData, unknown> & {
  getDataType: () => string
  getDataTypeDefinition: () => DataTypeDefinition
  getCellEditor: () => unknown
}
type AnyCell = Cell<TableFeatures, RowData, unknown> & {
  getCanEdit: () => boolean
  getFormattedValue: () => string
  getIsCovered?: () => boolean
  getIsPlaceholder?: () => boolean
  column: AnyColumn
}

interface ClipboardTable extends Table_Clipboard {
  options: TableOptions_Clipboard
  atoms: { cellSelection: { get: () => CellSelectionState } }
  getLocale: () => string | undefined
  getText: () => DataGridText
  getCellSelectionBounds: () => CellSelectionBounds[]
  getCellSelectionColumnIndexes: () => Record<string, number>
  getRowsInDisplayOrder: () => AnyRow[]
  getVisibleLeafColumns: () => AnyColumn[]
  getFocusedCell: () => AnyCell | undefined
  setCellSelection: (updater: Updater<CellSelectionState>) => void
  applyEditTransaction: (transaction: EditTransaction) => void
}

interface Copied extends ClipboardData {
  cut: boolean
  /** Raw values are used only when the pasted text has no header row. */
  withHeaders: boolean
  /** Raw values by clipboard position, with each source column's data type. */
  values: unknown[][]
  dataTypes: string[]
  cells: { rowId: string; columnId: string }[]
}

const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

// Columns without a value (row selection, drag handles) take no clipboard column.
function dataColumns(table: ClipboardTable) {
  const indexes = table.getCellSelectionColumnIndexes()
  const columns: (AnyColumn | undefined)[] = []
  for (const column of table.getVisibleLeafColumns()) {
    const index = indexes[column.id]
    if (index !== undefined) columns[index] = column
  }
  return columns
}

function selectionBounds(
  table: ClipboardTable
): CellSelectionBounds | undefined {
  const bounds = table.getCellSelectionBounds()
  if (bounds.length) {
    return bounds.reduce((a, b) => ({
      minRowIndex: Math.min(a.minRowIndex, b.minRowIndex),
      maxRowIndex: Math.max(a.maxRowIndex, b.maxRowIndex),
      minColumnIndex: Math.min(a.minColumnIndex, b.minColumnIndex),
      maxColumnIndex: Math.max(a.maxColumnIndex, b.maxColumnIndex),
    }))
  }
  const focused = table.getFocusedCell()
  if (!focused) return undefined
  const rowIndex = table.getRowsInDisplayOrder().indexOf(focused.row)
  const columnIndex = table.getCellSelectionColumnIndexes()[focused.column.id]
  if (rowIndex < 0 || columnIndex === undefined) return undefined
  return {
    minRowIndex: rowIndex,
    maxRowIndex: rowIndex,
    minColumnIndex: columnIndex,
    maxColumnIndex: columnIndex,
  }
}

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const quoteField = (text: string) =>
  /[\t\n\r"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text

const headerLabel = (column: AnyColumn) => {
  const { header } = column.columnDef
  return typeof header === "string" ? header : column.id
}

function copy(
  table: ClipboardTable,
  options: CopyOptions,
  cut: boolean
): Copied | undefined {
  const bounds = selectionBounds(table)
  if (!bounds) return undefined
  const rows = table.getRowsInDisplayOrder()
  const columns = dataColumns(table)
    .slice(bounds.minColumnIndex, bounds.maxColumnIndex + 1)
    .filter((column): column is AnyColumn => !!column?.accessorFn)
  if (!columns.length) return undefined
  const texts: string[][] = []
  const values: unknown[][] = []
  const cells: Copied["cells"] = []
  for (let r = bounds.minRowIndex; r <= bounds.maxRowIndex; r++) {
    const row = rows[r]
    if (!row) continue
    const byId = row.getAllCellsByColumnId() as Record<string, AnyCell>
    const rowTexts: string[] = []
    const rowValues: unknown[] = []
    for (const column of columns) {
      const cell = byId[column.id]
      const covered = !cell || cell.getIsCovered?.()
      rowTexts.push(covered ? "" : cell.getFormattedValue())
      rowValues.push(covered ? null : cell.getValue())
      if (cell) cells.push({ rowId: row.id, columnId: column.id })
    }
    texts.push(rowTexts)
    values.push(rowValues)
  }
  const headers =
    (options.includeHeaders ?? table.options.copyHeaders)
      ? columns.map(headerLabel)
      : undefined
  const lines = (headers ? [headers, ...texts] : texts).map((line) =>
    line.map(quoteField).join("\t")
  )
  const htmlRow = (line: string[], tag: "td" | "th") =>
    `<tr>${line.map((text) => `<${tag}>${escapeHtml(text)}</${tag}>`).join("")}</tr>`
  const html =
    "<table>" +
    (headers ? `<thead>${htmlRow(headers, "th")}</thead>` : "") +
    `<tbody>${texts.map((line) => htmlRow(line, "td")).join("")}</tbody></table>`
  return {
    text: lines.join("\n"),
    html,
    cut,
    withHeaders: !!headers,
    values,
    dataTypes: columns.map((column) => column.getDataType()),
    cells,
  }
}

/** Splits tab-separated text the way Excel writes it: quoted fields may hold tabs, newlines and `""`. */
export function parseClipboardText(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let i = 0
  let quoted = false
  while (i < text.length) {
    const char = text[i]!
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i += 2
        continue
      }
      if (char === '"') {
        quoted = false
        i++
        continue
      }
      field += char
      i++
      continue
    }
    if (char === '"' && field === "") {
      quoted = true
      i++
    } else if (char === "\t") {
      row.push(field)
      field = ""
      i++
    } else if (char === "\n" || char === "\r") {
      row.push(field)
      rows.push(row)
      row = []
      field = ""
      i += char === "\r" && text[i + 1] === "\n" ? 2 : 1
    } else {
      field += char
      i++
    }
  }
  if (field !== "" || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function canPaste(cell: AnyCell) {
  const { column, row } = cell
  if (!column.accessorFn) return false
  if (column.getCellEditor()) return cell.getCanEdit()
  if (row.getIsGrouped?.() || cell.getIsPlaceholder?.()) return false
  const editable = (column.columnDef as { editable?: unknown }).editable
  return typeof editable === "function" ? !!editable(cell) : !!editable
}

const normalizeText = (text: string) => text.replace(/\r\n?/g, "\n")

function paste(
  table: ClipboardTable,
  text: string,
  copied: Copied | undefined
): PasteResult & { cut: boolean } {
  const none = { transaction: undefined, rejected: [], cut: false }
  const matrix = parseClipboardText(text)
  const height = matrix.length
  const width = Math.max(0, ...matrix.map((line) => line.length))
  const bounds = selectionBounds(table)
  if (!height || !width || !bounds) return none
  const own =
    copied && normalizeText(copied.text) === normalizeText(text)
      ? copied
      : undefined
  const rows = table.getRowsInDisplayOrder()
  const allColumns = dataColumns(table)
  const columnsFrom = allColumns
    .slice(bounds.minColumnIndex)
    .filter((column): column is AnyColumn => !!column?.accessorFn)
  const selectedColumnCount = allColumns
    .slice(bounds.minColumnIndex, bounds.maxColumnIndex + 1)
    .filter((column) => column?.accessorFn).length
  const selectedRowCount = bounds.maxRowIndex - bounds.minRowIndex + 1
  // Excel: one value or an exact multiple fills the selection, else paste the block at its corner.
  const tiles =
    selectedRowCount % height === 0 && selectedColumnCount % width === 0
  const rowCount = tiles
    ? selectedRowCount
    : Math.min(height, rows.length - bounds.minRowIndex)
  const columnCount = tiles
    ? selectedColumnCount
    : Math.min(width, columnsFrom.length)

  const context = { locale: table.getLocale(), text: table.getText() }
  const changes: CellChange[] = []
  const rejected: PasteRejection[] = []
  const targets = new Set<string>()
  for (let r = 0; r < rowCount; r++) {
    const row = rows[bounds.minRowIndex + r]
    if (!row) continue
    const byId = row.getAllCellsByColumnId() as Record<string, AnyCell>
    for (let c = 0; c < columnCount; c++) {
      const column = columnsFrom[c]
      const cell = column && byId[column.id]
      if (!cell) continue
      targets.add(`${row.id}\u0000${column.id}`)
      const source = matrix[r % height]?.[c % width] ?? ""
      if (!canPaste(cell)) {
        rejected.push({
          rowId: row.id,
          columnId: column.id,
          text: source,
          reason: "readOnly",
        })
        continue
      }
      let value: unknown
      if (
        own &&
        !own.withHeaders &&
        own.dataTypes[c % width] === column.getDataType()
      ) {
        value = own.values[r % height]?.[c % width]
      } else {
        const definition = column.getDataTypeDefinition()
        value = definition.parse?.(source, {
          ...context,
          formatOptions: (column.columnDef as { formatOptions?: FormatOptions })
            .formatOptions,
        })
      }
      if (value === undefined) {
        rejected.push({
          rowId: row.id,
          columnId: column.id,
          text: source,
          reason: "invalid",
        })
        continue
      }
      const oldValue = cell.getValue()
      if (sameValue(oldValue, value)) continue
      changes.push({
        rowId: row.id,
        columnId: column.id,
        oldValue,
        newValue: value,
      })
    }
  }

  const cut = !!own?.cut
  if (cut) {
    for (const source of own.cells) {
      if (targets.has(`${source.rowId}\u0000${source.columnId}`)) continue
      const cell = rows
        .find((row) => row.id === source.rowId)
        ?.getAllCellsByColumnId()[source.columnId] as AnyCell | undefined
      if (!cell || !canPaste(cell)) continue
      const oldValue = cell.getValue()
      if (oldValue === null) continue
      changes.push({ ...source, oldValue, newValue: null })
    }
  }

  const transaction: EditTransaction | undefined = changes.length
    ? { source: cut ? "cut" : "paste", changes }
    : undefined
  if (transaction) table.applyEditTransaction(transaction)

  const first = rows[bounds.minRowIndex]
  const last = rows[bounds.minRowIndex + rowCount - 1]
  const firstColumn = columnsFrom[0]
  const lastColumn = columnsFrom[columnCount - 1]
  if (!tiles && first && last && firstColumn && lastColumn) {
    table.setCellSelection([
      {
        anchorRowId: first.id,
        anchorColumnId: firstColumn.id,
        focusRowId: last.id,
        focusColumnId: lastColumn.id,
      },
    ])
  }
  if (rejected.length) table.options.onPasteRejected?.(rejected)
  return { transaction, rejected, cut }
}

/** Writes copied cells to the system clipboard (plain text and HTML where the browser allows). */
export async function writeClipboardData(data: ClipboardData | undefined) {
  const clipboard = globalThis.navigator?.clipboard
  if (!data || !clipboard) return
  try {
    await clipboard.write([
      new ClipboardItem({
        "text/plain": new Blob([data.text], { type: "text/plain" }),
        "text/html": new Blob([data.html], { type: "text/html" }),
      }),
    ])
  } catch {
    await clipboard.writeText(data.text)
  }
}

function cellMenuItems({ table: anyTable }: CellMenuContext): CellMenuItem[] {
  const table = anyTable as unknown as ClipboardTable
  const text = table.getText()
  const clipboard = globalThis.navigator?.clipboard
  return [
    {
      id: "copy",
      label: text.cellMenuCopy,
      group: "clipboard",
      onSelect: () => void writeClipboardData(table.copyCellRange()),
    },
    {
      id: "copyWithHeaders",
      label: text.cellMenuCopyWithHeaders,
      group: "clipboard",
      onSelect: () =>
        void writeClipboardData(table.copyCellRange({ includeHeaders: true })),
    },
    {
      id: "cut",
      label: text.cellMenuCut,
      group: "clipboard",
      onSelect: () => void writeClipboardData(table.cutCellRange()),
    },
    {
      id: "paste",
      label: text.cellMenuPaste,
      group: "clipboard",
      disabled: !clipboard?.readText,
      onSelect: () =>
        void clipboard?.readText().then((pasted) => table.pasteText(pasted)),
    },
  ]
}

export const clipboardFeature: TableFeature & CellMenuItemProvider = {
  getCellMenuItems: cellMenuItems,
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as ClipboardTable
    let copied: Copied | undefined
    const store = (options: CopyOptions = {}, cut: boolean) => {
      const result = copy(table, options, cut)
      copied = result
      return result && { text: result.text, html: result.html }
    }
    assignTableAPIs("clipboardFeature", anyTable, {
      table_copyCellRange: {
        fn: (options?: CopyOptions) => store(options, false),
      },
      table_cutCellRange: {
        fn: (options?: CopyOptions) => store(options, true),
      },
      table_cancelCut: {
        fn: () => {
          if (copied) copied = { ...copied, cut: false }
        },
      },
      table_getHasPendingCut: { fn: () => !!copied?.cut },
      table_pasteText: {
        fn: (text: string) => {
          const { cut, ...result } = paste(table, text, copied)
          if (cut) copied = undefined
          return result
        },
      },
    })
  },
}
