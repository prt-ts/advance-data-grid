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

import {
  getCellPosition,
  stepFocus,
  type FocusKeyEvent,
  type FocusMove,
  type FocusMoveOptions,
  type FocusPosition,
  type NavigationTable,
} from "@/headless/keyboard-navigation-feature"

/** Count, sum, average, min and max of the cells in the Cell Ranges. */
export interface CellRangeSummary {
  /** Selected cells that hold a value. */
  count: number
  /** Selected cells that hold a number; the other figures are over these. */
  numericCount: number
  sum: number
  average: number
  min: number
  max: number
  /** The one column every number came from, so figures can use its format; else undefined. */
  column: Column<TableFeatures, RowData, unknown> | undefined
}

export interface Table_CellRange<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** True while a pointer drag is selecting a Cell Range. */
  getIsSelectingCellRange: () => boolean
  /** True when the Cell Ranges cover more than the Focused Cell. */
  getHasCellRange: () => boolean
  /** The move Shift+key extends the Cell Range by, or `undefined` when the key doesn't extend it. */
  getCellRangeMoveForKey: (event: FocusKeyEvent) => FocusMove | undefined
  /** Moves the free corner of the last Cell Range; the Focused Cell stays. Returns the corner's new position. */
  extendCellRange: (
    move: FocusMove,
    options?: FocusMoveOptions
  ) => FocusPosition<TFeatures, TData> | undefined
  /** Figures over the selected cells; undefined while no Cell Range is selected. */
  getCellRangeSummary: () => CellRangeSummary | undefined
}

declare module "@tanstack/table-core" {
  interface Plugins {
    cellRangeFeature: TableFeature
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellRangeFeature: Table_CellRange<TFeatures, TData>
  }
}

type AnyRow = Row<TableFeatures, RowData>
type AnyCell = Cell<TableFeatures, RowData, unknown>
type AnyColumn = Column<TableFeatures, RowData, unknown>

type RangeTable = NavigationTable & {
  atoms: {
    cellSelection: { get: () => CellSelectionState }
    rowPinning?: { get: () => { top: string[]; bottom: string[] } }
  }
  options: { enableCellSelection?: unknown }
  setCellSelection: (updater: Updater<CellSelectionState>) => void
  _isSelectingCells: boolean
  getSelectedCellCount: () => number
  getCellSelectionBounds: () => CellSelectionBounds[]
  getRowsInDisplayOrder: () => AnyRow[]
  getFocusMoveForKey: (event: FocusKeyEvent) => FocusMove | undefined
  getFocusPosition: () => FocusPosition<TableFeatures, RowData> | undefined
  getTopRows?: () => AnyRow[]
  getCenterRows?: () => AnyRow[]
  getBottomRows?: () => AnyRow[]
}

function extendCellRange(
  table: RangeTable,
  move: FocusMove,
  options?: FocusMoveOptions
) {
  const ranges = table.atoms.cellSelection.get()
  const active = ranges[ranges.length - 1]
  const from = active
    ? getCellPosition(table, active.focusRowId, active.focusColumnId)
    : table.getFocusPosition()
  if (!from) return undefined
  const next = stepFocus(table, from, move, options)
  if (!next) return undefined
  const corner = {
    focusRowId: next.cell.row.id,
    focusColumnId: next.cell.column.id,
  }
  table.setCellSelection((old) =>
    active
      ? [...old.slice(0, -1), { ...active, ...corner }]
      : [
          {
            anchorRowId: from.cell.row.id,
            anchorColumnId: from.cell.column.id,
            ...corner,
          },
        ]
  )
  return next
}

function getCellRangeMoveForKey(table: RangeTable, event: FocusKeyEvent) {
  if (!event.shiftKey || event.key === "Tab") return undefined
  const move = table.getFocusMoveForKey({ ...event, shiftKey: false })
  return move === "next" || move === "previous" ? undefined : move
}

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === ""

function getCellRangeSummary(
  table: RangeTable,
  bounds: CellSelectionBounds[],
  rows: AnyRow[],
  columnIndexes: Record<string, number>
): CellRangeSummary | undefined {
  if (table.getSelectedCellCount() < 2) return undefined
  const columns: AnyColumn[] = []
  for (const column of table.getVisibleLeafColumns?.() ??
    table.getAllLeafColumns()) {
    const index = columnIndexes[column.id]
    if (index !== undefined) columns[index] = column
  }
  let count = 0
  let numericCount = 0
  let sum = 0
  let min = Infinity
  let max = -Infinity
  let column: AnyColumn | undefined | null = null
  for (const bound of bounds) {
    for (let r = bound.minRowIndex; r <= bound.maxRowIndex; r++) {
      const cells = rows[r]?.getAllCellsByColumnId()
      if (!cells) continue
      for (let c = bound.minColumnIndex; c <= bound.maxColumnIndex; c++) {
        const id = columns[c]?.id
        const cell = (id ? cells[id] : undefined) as
          (AnyCell & { getIsCovered?: () => boolean }) | undefined
        if (!cell || !cell.getCanSelect() || cell.getIsCovered?.()) continue
        const value = cell.getValue()
        if (isEmpty(value)) continue
        count++
        if (typeof value !== "number" || !Number.isFinite(value)) continue
        numericCount++
        sum += value
        if (value < min) min = value
        if (value > max) max = value
        column =
          column === null || column === cell.column ? cell.column : undefined
      }
    }
  }
  if (!numericCount) {
    return {
      count,
      numericCount,
      sum: 0,
      average: 0,
      min: 0,
      max: 0,
      column: undefined,
    }
  }
  return {
    count,
    numericCount,
    sum,
    average: sum / numericCount,
    min,
    max,
    column: column ?? undefined,
  }
}

// The Grid draws pinned rows first and last, so selection indexes must follow that order.
function pinnedDisplayOrder(table: RangeTable) {
  const stock = table.getRowsInDisplayOrder
  let cache: {
    top: AnyRow[]
    center: AnyRow[]
    bottom: AnyRow[]
    rows: AnyRow[]
  }
  let stamped: AnyRow[] | undefined
  const stamp = (rows: AnyRow[]) => {
    if (rows === stamped) return rows
    for (let i = 0; i < rows.length; i++) {
      ;(
        rows[i] as AnyRow & { _displayIndexCache?: number }
      )._displayIndexCache = i
    }
    stamped = rows
    return rows
  }
  return () => {
    const pinning = table.atoms.rowPinning?.get()
    if (!pinning?.top.length && !pinning?.bottom.length) return stamp(stock())
    const top = table.getTopRows?.() ?? []
    const center = table.getCenterRows?.() ?? []
    const bottom = table.getBottomRows?.() ?? []
    if (
      cache?.top !== top ||
      cache.center !== center ||
      cache.bottom !== bottom
    ) {
      cache = { top, center, bottom, rows: [...top, ...center, ...bottom] }
    }
    return stamp(cache.rows)
  }
}

export const cellRangeFeature: TableFeature = {
  constructTableAPIs: (table) => {
    const grid = table as unknown as RangeTable
    grid.getRowsInDisplayOrder = pinnedDisplayOrder(grid)
    assignTableAPIs("cellRangeFeature", table, {
      table_getIsSelectingCellRange: { fn: () => grid._isSelectingCells },
      table_getHasCellRange: {
        fn: () => {
          // counting walks the row model, and every cell asks this while scrolling
          const ranges = grid.atoms.cellSelection?.get() ?? []
          const [first] = ranges
          if (!first) return false
          if (
            ranges.length === 1 &&
            first.anchorRowId === first.focusRowId &&
            first.anchorColumnId === first.focusColumnId
          ) {
            return false
          }
          return grid.getSelectedCellCount() > 1
        },
      },
      table_getCellRangeMoveForKey: {
        fn: (event: FocusKeyEvent) => getCellRangeMoveForKey(grid, event),
      },
      table_extendCellRange: {
        fn: (move: FocusMove, options?: FocusMoveOptions) =>
          extendCellRange(grid, move, options),
      },
      table_getCellRangeSummary: {
        fn: (
          bounds: CellSelectionBounds[],
          rows: AnyRow[],
          columnIndexes: Record<string, number>
        ) => getCellRangeSummary(grid, bounds, rows, columnIndexes),
        memoDeps: () => [
          grid.getCellSelectionBounds(),
          grid.getRowsInDisplayOrder(),
          grid.getCellSelectionColumnIndexes(),
        ],
      },
    })
  },
}
