import {
  assignTableAPIs,
  makeStateUpdater,
  type CellSelectionBounds,
  type CellSelectionState,
  type OnChangeFn,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import type { EditTransaction } from "@/headless/cell-editing-feature"
import {
  getColumns,
  type NavigationTable,
} from "@/headless/keyboard-navigation-feature"
import { convertValue, isSameKind } from "@/headless/cell-values"
import {
  allowsCellRange,
  canWriteCell,
  getRangeCells,
  writeCells,
  type CellWrite,
  type RangeCells,
} from "@/headless/range-cells"

export interface FillHandleCell {
  rowId: string
  columnId: string
}

export interface TableState_FillHandle {
  /** The cells a Fill Handle drag would cover, source included; null while not dragging. */
  fillPreview: CellSelectionBounds | null
}

export interface TableOptions_FillHandle {
  /** Shows the Fill Handle on the last Cell Range. Off when omitted. */
  enableFillHandle?: boolean
  onFillPreviewChange?: OnChangeFn<CellSelectionBounds | null>
}

export interface Table_FillHandle {
  setFillPreview: (updater: Updater<CellSelectionBounds | null>) => void
  /** The cell that carries the Fill Handle: the end corner of the last Cell Range. */
  getFillHandleCell: () => FillHandleCell | undefined
  /** The source plus the cells a fill to this cell covers; undefined when the cell is inside the source. */
  getFillBounds: (
    rowId: string,
    columnId: string
  ) => CellSelectionBounds | undefined
  /** Fills from the last Cell Range up to this cell as one Edit Transaction (source `fill`) and selects the result. */
  fillToCell: (rowId: string, columnId: string) => EditTransaction | undefined
  /** Like Excel's Ctrl+D and Ctrl+R: copies the last Cell Range's first row down it, or its first column across it. A range one cell deep takes the cells above it, or before it. */
  fillCellRange: (direction: FillDirection) => EditTransaction | undefined
  /** Grows or shrinks `fillPreview` by one row or column, from the last Cell Range; returns the cell it now reaches. */
  moveFillPreview: (move: FillMove) => FillHandleCell | undefined
  /** Fills the cells `fillPreview` covers, like the end of a Fill Handle drag, and closes it. */
  commitFillPreview: () => EditTransaction | undefined
  /** The move Alt+Shift+arrow makes, while the Fill Handle is on and a Cell Range is selected. */
  getFillMoveForKey: (event: FillKeyEvent) => FillMove | undefined
  /** Ctrl/Cmd+D gives `"down"`, Ctrl/Cmd+R `"right"`, while the Fill Handle is on and a Cell Range is selected. */
  getFillDirectionForKey: (event: FillKeyEvent) => FillDirection | undefined
}

export type FillDirection = "down" | "right"

export type FillMove = "up" | "down" | "left" | "right"

export interface FillKeyEvent {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  shiftKey: boolean
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    fillHandleFeature: TableFeature
  }
  interface TableState_FeatureMap {
    fillHandleFeature: TableState_FillHandle
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    fillHandleFeature: TableOptions_FillHandle
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    fillHandleFeature: Table_FillHandle
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyRow = Row<TableFeatures, RowData>

type FillTable = NavigationTable & {
  options: TableOptions_FillHandle & { enableCellSelection?: boolean }
  atoms: {
    cellSelection: { get: () => CellSelectionState }
    fillPreview?: { get: () => CellSelectionBounds | null }
  }
  getCellSelectionBounds: () => CellSelectionBounds[]
  getRowsInDisplayOrder: () => AnyRow[]
  setCellSelection: (updater: Updater<CellSelectionState>) => void
  setFillPreview: (updater: Updater<CellSelectionBounds | null>) => void
  getDirection?: () => "ltr" | "rtl"
}

type AnyCell = NonNullable<ReturnType<RangeCells["cellAt"]>>

const isDate = (value: unknown): value is Date =>
  value instanceof Date && !Number.isNaN(value.getTime())

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value)

// The step between neighbours when it is the same all along; undefined otherwise.
function constantStep(keys: number[]) {
  const step = keys[1]! - keys[0]!
  const tolerance = 1e-9 * Math.max(1, Math.abs(step))
  for (let i = 2; i < keys.length; i++) {
    if (Math.abs(keys[i]! - keys[i - 1]! - step) > tolerance) {
      return undefined
    }
  }
  return step
}

const timeOfDay = (date: Date) =>
  date.getTime() -
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

function dateSeries(dates: Date[]): ((index: number) => Date) | undefined {
  const first = dates[0]!
  const sameTime = dates.every((date) => timeOfDay(date) === timeOfDay(first))
  if (sameTime && dates.every((date) => date.getDate() === first.getDate())) {
    const step = constantStep(
      dates.map((date) => date.getFullYear() * 12 + date.getMonth())
    )
    if (step) {
      return (index) => {
        const month = first.getMonth() + index * step
        const lastDay = new Date(first.getFullYear(), month + 1, 0).getDate()
        const date = new Date(first)
        date.setFullYear(
          first.getFullYear(),
          month,
          Math.min(first.getDate(), lastDay)
        )
        return date
      }
    }
  }
  if (sameTime) {
    const step = constantStep(
      dates.map(
        (date) =>
          Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
          86_400_000
      )
    )
    if (step) {
      return (index) => {
        const date = new Date(first)
        date.setDate(first.getDate() + index * step)
        return date
      }
    }
  }
  const step = constantStep(dates.map((date) => date.getTime()))
  if (step) return (index) => new Date(first.getTime() + index * step)
  return undefined
}

const TEXT_NUMBER = /^(.*?)(\d+)$/

// "Item 1", "Item 2" continue as "Item 3": same text, steady number at the end
function textSeries(values: string[]): ((index: number) => string) | undefined {
  const parts = values.map((value) => TEXT_NUMBER.exec(value))
  const prefix = parts[0]?.[1]
  if (parts.some((part) => !part || part[1] !== prefix)) return undefined
  const numbers = parts.map((part) => Number(part![2]))
  const step = constantStep(numbers)
  if (!step) return undefined
  return (index) => {
    const number = numbers[0]! + index * step
    return number < 0 ? values[0]! : `${prefix}${number}`
  }
}

// Numbers, dates and numbered text with a steady step continue the series; anything else repeats.
function createFillSeries(values: unknown[]): (index: number) => unknown {
  const n = values.length
  const copy = (index: number) => values[((index % n) + n) % n]
  if (n < 2) return copy
  if (values.every((value) => typeof value === "string")) {
    return textSeries(values as string[]) ?? copy
  }
  if (values.every(isNumber)) {
    const step = constantStep(values)
    if (!step) return copy
    const first = values[0]!
    return (index) => Number((first + index * step).toPrecision(15))
  }
  if (values.every(isDate)) return dateSeries(values) ?? copy
  return copy
}

function lastBounds(table: FillTable) {
  if (table.options.enableFillHandle !== true) return undefined
  if (table.options.enableCellSelection === false) return undefined
  const ranges = table.atoms.cellSelection.get()
  const last = ranges[ranges.length - 1]
  if (!last || last.operation === "exclude") return undefined
  return table.getCellSelectionBounds().at(-1)
}

function getFillBounds(
  table: FillTable,
  rowId: string,
  columnId: string
): CellSelectionBounds | undefined {
  const source = lastBounds(table)
  if (!source) return undefined
  const rowIndex = table
    .getRowsInDisplayOrder()
    .findIndex((row) => row.id === rowId)
  const columnIndex = table.getCellSelectionColumnIndexes()[columnId]
  if (rowIndex < 0 || columnIndex === undefined) return undefined
  const below = Math.max(0, rowIndex - source.maxRowIndex)
  const above = Math.max(0, source.minRowIndex - rowIndex)
  const after = Math.max(0, columnIndex - source.maxColumnIndex)
  const before = Math.max(0, source.minColumnIndex - columnIndex)
  const vertical = Math.max(below, above)
  const horizontal = Math.max(after, before)
  if (!vertical && !horizontal) return undefined
  // like Excel: the axis the pointer has moved further along wins
  if (vertical >= horizontal) {
    return {
      ...source,
      minRowIndex: Math.min(source.minRowIndex, rowIndex),
      maxRowIndex: Math.max(source.maxRowIndex, rowIndex),
    }
  }
  return {
    ...source,
    minColumnIndex: Math.min(source.minColumnIndex, columnIndex),
    maxColumnIndex: Math.max(source.maxColumnIndex, columnIndex),
  }
}

function fillToCell(table: FillTable, rowId: string, columnId: string) {
  const source = lastBounds(table)
  const target = getFillBounds(table, rowId, columnId)
  if (!source || !target) return undefined
  const cells = getRangeCells(table)
  const vertical =
    target.minRowIndex !== source.minRowIndex ||
    target.maxRowIndex !== source.maxRowIndex
  const writes: CellWrite[] = []
  const lines = vertical
    ? [source.minColumnIndex, source.maxColumnIndex]
    : [source.minRowIndex, source.maxRowIndex]
  const [from, to] = vertical
    ? [source.minRowIndex, source.maxRowIndex]
    : [source.minColumnIndex, source.maxColumnIndex]
  const [targetFrom, targetTo] = vertical
    ? [target.minRowIndex, target.maxRowIndex]
    : [target.minColumnIndex, target.maxColumnIndex]
  for (let line = lines[0]!; line <= lines[1]!; line++) {
    const position = (step: number): [number, number] =>
      vertical ? [step, line] : [line, step]
    const sources: (AnyCell | undefined)[] = []
    for (let step = from; step <= to; step++) {
      sources.push(cells.cellAt(...position(step)))
    }
    const values = sources.map((source) => source?.getValue())
    const series = createFillSeries(values)
    for (let step = targetFrom; step <= targetTo; step++) {
      if (step >= from && step <= to) continue
      const cell = cells.shownCellAt(...position(step))
      const source = sources.at((step - from) % sources.length)
      if (!cell || !source || !canWriteCell(cell)) continue
      const value = convertValue(cell, source, series(step - from))
      if (value !== undefined) writes.push({ cell, value })
    }
  }
  selectFilled(table, cells, target)
  return writeCells(table, "fill", writes)
}

// a neighbour outside the Cell Range was not chosen, so it must hold a value of the same kind
function canTakeNeighbour(cell: AnyCell, source: AnyCell) {
  return (
    !!source.column.accessorFn &&
    !source.row.getIsGrouped?.() &&
    isSameKind(cell, source)
  )
}

const signedReach = (
  preview: CellSelectionBounds,
  source: CellSelectionBounds,
  axis: "Row" | "Column"
) =>
  preview[`max${axis}Index`] - source[`max${axis}Index`] ||
  preview[`min${axis}Index`] - source[`min${axis}Index`]

// the cell a preview reaches, `rows` and `columns` past the source
function reachedCell(
  table: FillTable,
  source: CellSelectionBounds,
  rows: number,
  columns: number
): FillHandleCell | undefined {
  const cells = getRangeCells(table)
  const at = (from: number, to: number, by: number) =>
    by < 0 ? from + by : to + by
  const row = cells.rows[at(source.minRowIndex, source.maxRowIndex, rows)]
  const column =
    cells.columns[at(source.minColumnIndex, source.maxColumnIndex, columns)]
  // rows not loaded yet are holes
  if (!row || !column || !allowsCellRange(column)) return undefined
  return { rowId: row.id, columnId: column.id }
}

function moveFillPreview(table: FillTable, move: FillMove) {
  const source = lastBounds(table)
  if (!source) return undefined
  const preview = table.atoms.fillPreview?.get() ?? source
  const vertical = move === "up" || move === "down"
  const step = move === "up" || move === "left" ? -1 : 1
  // a fill goes one way: a move along the other axis starts over
  const reach = signedReach(preview, source, vertical ? "Row" : "Column") + step
  const target = vertical
    ? reachedCell(table, source, reach, 0)
    : reachedCell(table, source, 0, reach)
  if (!target) return undefined
  table.setFillPreview(
    getFillBounds(table, target.rowId, target.columnId) ?? null
  )
  return target
}

function commitFillPreview(table: FillTable) {
  const source = lastBounds(table)
  const preview = table.atoms.fillPreview?.get()
  table.setFillPreview(null)
  if (!source || !preview) return undefined
  const target = reachedCell(
    table,
    source,
    signedReach(preview, source, "Row"),
    signedReach(preview, source, "Column")
  )
  return target && fillToCell(table, target.rowId, target.columnId)
}

const fillMoves: Record<string, FillMove> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
}

function getFillMoveForKey(table: FillTable, event: FillKeyEvent) {
  if (!event.altKey || !event.shiftKey) return undefined
  if (event.ctrlKey || event.metaKey || !lastBounds(table)) return undefined
  const move = fillMoves[event.key]
  if (table.getDirection?.() !== "rtl") return move
  return move === "left" ? "right" : move === "right" ? "left" : move
}

function fillCellRange(table: FillTable, direction: FillDirection) {
  const range = lastBounds(table)
  if (!range) return undefined
  const cells = getRangeCells(table)
  const writes: CellWrite[] = []
  const down = direction === "down"
  const [from, to] = down
    ? [range.minRowIndex, range.maxRowIndex]
    : [range.minColumnIndex, range.maxColumnIndex]
  const outside = from === to
  const sourceIndex = outside ? from - 1 : from
  // a value hidden under a merged cell is not the neighbour the user sees
  const sourceAt = outside ? cells.shownCellAt : cells.cellAt
  for (let r = range.minRowIndex; r <= range.maxRowIndex; r++) {
    for (let c = range.minColumnIndex; c <= range.maxColumnIndex; c++) {
      const source = down ? sourceAt(sourceIndex, c) : sourceAt(r, sourceIndex)
      const cell = cells.shownCellAt(r, c)
      if (outside && cell && source && !canTakeNeighbour(cell, source)) continue
      if (!cell || !source || cell === source || !canWriteCell(cell)) continue
      const value = convertValue(cell, source, source.getValue())
      if (value !== undefined) writes.push({ cell, value })
    }
  }
  return writeCells(table, "fill", writes)
}

// The last Cell Range grows over the filled cells; the Focused Cell stays when it is a corner.
function selectFilled(
  table: FillTable,
  { rows, columns }: RangeCells,
  target: CellSelectionBounds
) {
  table.setCellSelection((ranges) => {
    const last = ranges[ranges.length - 1]
    if (!last) return ranges
    const anchorRow = rows.findIndex((row) => row.id === last.anchorRowId)
    const anchorColumn = columns.findIndex(
      (column) => column.id === last.anchorColumnId
    )
    const rowFrom =
      anchorRow === target.maxRowIndex ? target.maxRowIndex : target.minRowIndex
    const columnFrom =
      anchorColumn === target.maxColumnIndex
        ? target.maxColumnIndex
        : target.minColumnIndex
    const rowTo =
      rowFrom === target.minRowIndex ? target.maxRowIndex : target.minRowIndex
    const columnTo =
      columnFrom === target.minColumnIndex
        ? target.maxColumnIndex
        : target.minColumnIndex
    const range = {
      anchorRowId: rows[rowFrom]!.id,
      anchorColumnId: columns[columnFrom]!.id,
      focusRowId: rows[rowTo]!.id,
      focusColumnId: columns[columnTo]!.id,
    }
    return [...ranges.slice(0, -1), range]
  })
}

export const fillHandleFeature: TableFeature = {
  getInitialState: (initialState) => ({
    fillPreview: null,
    ...initialState,
  }),
  getDefaultTableOptions: (table) => ({
    onFillPreviewChange: makeStateUpdater("fillPreview", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as FillTable
    assignTableAPIs("fillHandleFeature", anyTable, {
      table_setFillPreview: {
        fn: (updater: Updater<CellSelectionBounds | null>) =>
          table.options.onFillPreviewChange?.(updater),
      },
      table_getFillHandleCell: {
        fn: (
          _bounds: CellSelectionBounds[] | false,
          rows: AnyRow[],
          _columnIndexes: Record<string, number>
        ): FillHandleCell | undefined => {
          const source = lastBounds(table)
          if (!source) return undefined
          const row = rows[source.maxRowIndex]
          const column = getColumns(table)[source.maxColumnIndex]
          return row && column
            ? { rowId: row.id, columnId: column.id }
            : undefined
        },
        memoDeps: () => [
          table.options.enableFillHandle === true &&
            table.getCellSelectionBounds(),
          table.getRowsInDisplayOrder(),
          table.getCellSelectionColumnIndexes(),
        ],
      },
      table_getFillBounds: {
        fn: (rowId: string, columnId: string) =>
          getFillBounds(table, rowId, columnId),
      },
      table_fillToCell: {
        fn: (rowId: string, columnId: string) =>
          fillToCell(table, rowId, columnId),
      },
      table_fillCellRange: {
        fn: (direction: FillDirection) => fillCellRange(table, direction),
      },
      table_moveFillPreview: {
        fn: (move: FillMove) => moveFillPreview(table, move),
      },
      table_commitFillPreview: { fn: () => commitFillPreview(table) },
      table_getFillMoveForKey: {
        fn: (event: FillKeyEvent) => getFillMoveForKey(table, event),
      },
      table_getFillDirectionForKey: {
        fn: (event: FillKeyEvent): FillDirection | undefined => {
          if (!(event.ctrlKey || event.metaKey) || event.altKey)
            return undefined
          if (event.shiftKey || !lastBounds(table)) return undefined
          const key = event.key.toLowerCase()
          return key === "d" ? "down" : key === "r" ? "right" : undefined
        },
      },
    })
  },
}
