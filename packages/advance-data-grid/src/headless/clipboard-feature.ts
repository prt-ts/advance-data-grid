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

import { getShownCell } from "@/headless/group-tree-feature"
import type { EditTransaction } from "@/headless/cell-editing-feature"
import type {
  CellMenuContext,
  CellMenuItem,
  CellMenuItemProvider,
} from "@/headless/cell-menu-feature"
import type { DataTypeDefinition } from "@/headless/data-types"
import {
  holdSameValues,
  isListCell,
  parseCellText,
} from "@/headless/cell-values"
import type { DataGridText } from "@/headless/grid-text"
import {
  canWriteCell,
  getRangeCells,
  getClearWrites,
  getSelectedCells,
  writeCells,
  type CellWrite,
  type RangeCells,
} from "@/headless/range-cells"
import { isRowNavigation } from "@/headless/row-navigation-feature"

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
  /** Empties the editable cells of the Cell Ranges as one Edit Transaction (source `clear`). */
  clearCellRangeValues: () => EditTransaction | undefined
  /** Forgets a pending cut, so pasting it no longer clears the source. */
  cancelCut: () => void
  /** Whether cut cells are waiting to be pasted. */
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
  getDataTypeDefinition: (name: string) => DataTypeDefinition
  getText: () => DataGridText
  getCellSelectionBounds: () => CellSelectionBounds[]
  getCellSelectionColumnIndexes: () => Record<string, number>
  getRowsInDisplayOrder: () => AnyRow[]
  getVisibleLeafColumns: () => AnyColumn[]
  getFocusedCell: () => AnyCell | undefined
  setCellSelection: (updater: Updater<CellSelectionState>) => void
}

interface Copied extends ClipboardData {
  cut: boolean
  /** Raw values are used only when the pasted text has no header row. */
  withHeaders: boolean
  /** Raw values by clipboard position, with each source column's data type. */
  values: unknown[][]
  dataTypes: string[][]
  /** Whether each source cell holds a list. */
  lists: boolean[][]
  cells: { rowId: string; columnId: string }[]
}

function selectionBounds(
  table: ClipboardTable
): CellSelectionBounds | undefined {
  if (isRowNavigation(table)) {
    // the row is what the user is on, not one of its cells
    const row = focusedBounds(table)
    return row && { ...row, minColumnIndex: 0, maxColumnIndex: Infinity }
  }
  const bounds = table.getCellSelectionBounds()
  if (bounds.length) {
    return bounds.reduce((a, b) => ({
      minRowIndex: Math.min(a.minRowIndex, b.minRowIndex),
      maxRowIndex: Math.max(a.maxRowIndex, b.maxRowIndex),
      minColumnIndex: Math.min(a.minColumnIndex, b.minColumnIndex),
      maxColumnIndex: Math.max(a.maxColumnIndex, b.maxColumnIndex),
    }))
  }
  return focusedBounds(table)
}

function focusedBounds(table: ClipboardTable): CellSelectionBounds | undefined {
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

// Columns without a value (row selection, drag handles) take no clipboard column.
const valueColumns = (grid: RangeCells, from: number, to: number) =>
  grid.columns.flatMap((column, index) =>
    column.accessorFn && index >= from && index <= to ? [index] : []
  )

function copy(
  table: ClipboardTable,
  options: CopyOptions,
  cut: boolean
): Copied | undefined {
  const bounds = selectionBounds(table)
  if (!bounds) return undefined
  const grid = getRangeCells(table)
  const columnIndexes = valueColumns(
    grid,
    bounds.minColumnIndex,
    bounds.maxColumnIndex
  )
  if (!columnIndexes.length) return undefined
  const columns = columnIndexes.map((c) => grid.columns[c] as AnyColumn)
  const texts: string[][] = []
  const values: unknown[][] = []
  const dataTypes: string[][] = []
  const lists: boolean[][] = []
  const cells: Copied["cells"] = []
  for (let r = bounds.minRowIndex; r <= bounds.maxRowIndex; r++) {
    const row = grid.rows[r]
    if (!row) continue
    const rowTexts: string[] = []
    const rowValues: unknown[] = []
    const rowTypes: string[] = []
    const rowLists: boolean[] = []
    columnIndexes.forEach((c, index) => {
      const cell = grid.shownCellAt(r, c) as AnyCell | undefined
      rowTexts.push(cell ? cell.getFormattedValue() : "")
      const shown = cell && getShownCell(cell)
      rowValues.push(shown ? shown.getValue() : null)
      rowLists.push(!!shown && isListCell(shown))
      rowTypes.push(
        ((shown?.column ?? columns[index]) as AnyColumn).getDataType()
      )
      cells.push({ rowId: row.id, columnId: columns[index]!.id })
    })
    texts.push(rowTexts)
    values.push(rowValues)
    dataTypes.push(rowTypes)
    lists.push(rowLists)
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
    dataTypes,
    lists,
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

const normalizeText = (text: string) => text.replace(/\r\n?/g, "\n")

// whether the copied value can be written as it is, without going through its text
function fits(
  { dataTypes, lists, cells }: Copied,
  row: number,
  index: number,
  cell: ReturnType<RangeCells["cellAt"]> & object
) {
  const column = cell.column as AnyColumn
  const dataType = dataTypes[row]?.[index]
  if (dataType === undefined) return false
  const sameType = dataType === column.getDataType()
  const from = cells[row * dataTypes[row]!.length + index]
  if (sameType && from?.columnId === column.id) return true
  if (lists[row]?.[index] !== isListCell(cell)) return false
  const table = column.table as unknown as ClipboardTable
  return (
    sameType ||
    holdSameValues(
      table.getDataTypeDefinition(dataType),
      column.getDataTypeDefinition()
    )
  )
}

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
  const grid = getRangeCells(table)
  const { rows } = grid
  const columnsFrom = valueColumns(grid, bounds.minColumnIndex, Infinity)
  const selectedColumnCount = columnsFrom.filter(
    (index) => index <= bounds.maxColumnIndex
  ).length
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

  const writes: CellWrite[] = []
  const rejected: PasteRejection[] = []
  const targets = new Set<string>()
  for (let r = 0; r < rowCount; r++) {
    const rowIndex = bounds.minRowIndex + r
    const row = rows[rowIndex]
    if (!row) continue
    for (let c = 0; c < columnCount; c++) {
      const columnIndex = columnsFrom[c]!
      const column = grid.columns[columnIndex] as AnyColumn
      targets.add(`${row.id}\u0000${column.id}`)
      const cell = grid.shownCellAt(rowIndex, columnIndex)
      if (!cell) continue
      const source = matrix[r % height]?.[c % width] ?? ""
      if (!canWriteCell(cell)) {
        rejected.push({
          rowId: row.id,
          columnId: column.id,
          text: source,
          reason: "readOnly",
        })
        continue
      }
      const value =
        own && !own.withHeaders && fits(own, r % height, c % width, cell)
          ? own.values[r % height]?.[c % width]
          : parseCellText(cell, source)
      if (value === undefined) {
        rejected.push({
          rowId: row.id,
          columnId: column.id,
          text: source,
          reason: "invalid",
        })
        continue
      }
      writes.push({ cell, value })
    }
  }

  const cut = !!own?.cut
  if (cut) {
    for (const source of own.cells) {
      if (targets.has(`${source.rowId}\u0000${source.columnId}`)) continue
      // hidden cells are cleared too, or a cut merged value would show again
      const cell = rows
        .find((row) => row?.id === source.rowId)
        ?.getAllCellsByColumnId()[source.columnId]
      if (cell) writes.push(...getClearWrites([cell]))
    }
  }
  const transaction = writeCells(table, cut ? "cut" : "paste", writes)

  const first = rows[bounds.minRowIndex]
  const last = rows[bounds.minRowIndex + rowCount - 1]
  const firstColumn = grid.columns[columnsFrom[0]!]
  const lastColumn = grid.columns[columnsFrom[columnCount - 1]!]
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
      table_clearCellRangeValues: {
        fn: () =>
          writeCells(table, "clear", getClearWrites(getSelectedCells(table))),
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
