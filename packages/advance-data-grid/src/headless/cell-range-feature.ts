import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type CellSelectionBounds,
  type CellSelectionRange,
  type CellSelectionState,
  type Column,
  type Row,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import { isClientPaging } from "@/headless/client-paging-feature"
import {
  getCellPosition,
  getColumns,
  stepFocus,
  type FocusKeyEvent,
  type FocusMove,
  type FocusMoveOptions,
  type FocusPosition,
  type NavigationTable,
} from "@/headless/keyboard-navigation-feature"
import {
  allowsCellRange,
  getBoundsOf,
  getLoadedRowSpan,
  getRangeCells,
  isWholeColumns,
  trimBounds,
} from "@/headless/range-cells"
import { isRowNavigation } from "@/headless/row-navigation-feature"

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

export interface TableOptions_CellRange {
  /** A click on a column's header selects the column as a Cell Range, and a button in the header sorts it. Default false: a click sorts. */
  enableColumnSelection?: boolean
}

/** What selecting a column does to the Cell Ranges: take their place, stretch the last one, or add to (or remove from) them. */
export type ColumnSelectMode = "replace" | "extend" | "toggle"

export interface Column_CellRange {
  /** Whether the column can be selected as a Cell Range: it has values, and the Grid allows Cell Ranges. A Column Group stands for its shown columns, here and below. */
  getCanSelect: () => boolean
  /** True when every cell of the column is in a Cell Range. */
  getIsSelected: () => boolean
  /** True when the column is selected and nothing else is. */
  getIsOnlySelected: () => boolean
  /** Selects the whole column as a Cell Range, which stays whole as rows are sorted, filtered or loaded. Default mode `"replace"`. */
  select: (mode?: ColumnSelectMode) => void
  /** Takes a selected column out of the Cell Ranges; the Focused Cell stays in it. */
  unselect: () => void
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
  /** Makes the last Cell Range cover its columns' full height, or shrinks it to the Focused Cell when it does already; false when they can't be selected. */
  toggleCellRangeColumns: () => boolean
  /** Stretches the last Cell Range over every column; false when no column can be selected. */
  expandCellRangeToRows: () => boolean
  /** Selects every cell, as whole columns; false when no column can be selected. */
  expandCellRangeToAll: () => boolean
  /** Figures over the selected cells; undefined while no Cell Range is selected. */
  getCellRangeSummary: () => CellRangeSummary | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    cellRangeFeature: TableFeature
  }
  interface CellSelectionRange {
    /** The range covers its columns' full height; its rows only place the Focused Cell. */
    wholeColumns?: boolean
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellRangeFeature: TableOptions_CellRange
  }
  interface Column_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellRangeFeature: Column_CellRange
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    cellRangeFeature: Table_CellRange<TFeatures, TData>
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type AnyRow = Row<TableFeatures, RowData>
type AnyColumn = Column<TableFeatures, RowData, unknown>

type RangeTable = NavigationTable & {
  atoms: {
    cellSelection: { get: () => CellSelectionState }
    rowPinning?: { get: () => { top: string[]; bottom: string[] } }
  }
  options: {
    enableCellSelection?: unknown
    enableCellRangeSelection?: boolean
    enableMultiCellRangeSelection?: boolean
  }
  setCellSelection: (updater: Updater<CellSelectionState>) => void
  _isSelectingCells: boolean
  getSelectedCellCount: () => number
  getHasCellRange: () => boolean
  getCellSelectionBounds: () => CellSelectionBounds[]
  getRowsInDisplayOrder: () => AnyRow[]
  getFocusMoveForKey: (event: FocusKeyEvent) => FocusMove | undefined
  getFocusPosition: () => FocusPosition<TableFeatures, RowData> | undefined
  getTopRows?: () => AnyRow[]
  getCenterRows?: () => AnyRow[]
  getBottomRows?: () => AnyRow[]
}

function getFocusStart(table: RangeTable, rows: AnyRow[] | undefined) {
  const position = table.getFocusPosition()
  if (!position || !rows) return position
  const { row, column } = position.cell
  return getCellPosition(table, row.id, column.id, rows)
}

// The column nearest to `to` a Cell Range can end on, looking back towards `from`.
function getCornerColumn(table: RangeTable, from: number, to: number) {
  const columns = getColumns(table)
  const step = Math.sign(from - to)
  for (let index = to; ; index += step) {
    const column = columns[index]
    if (column && allowsCellRange(column)) return column
    if (index === from || !column) return undefined
  }
}

function extendCellRange(
  table: RangeTable,
  move: FocusMove,
  options?: FocusMoveOptions
) {
  const ranges = table.atoms.cellSelection.get()
  const active = ranges[ranges.length - 1]
  // a Cell Range runs on over the pages
  const rows = isClientPaging(table) ? table.getRowsInDisplayOrder() : undefined
  const from = active
    ? getCellPosition(table, active.focusRowId, active.focusColumnId, rows)
    : getFocusStart(table, rows)
  if (!from) return undefined
  const step = stepFocus(table, from, move, options, rows)
  if (!step) return undefined
  const column = getCornerColumn(table, from.columnIndex, step.columnIndex)
  const next =
    column && getCellPosition(table, step.cell.row.id, column.id, rows)
  if (!next) return undefined
  const corner = {
    focusRowId: next.cell.row.id,
    focusColumnId: next.cell.column.id,
  }
  const { wholeColumns, ...range } = active ?? {}
  // a move to another row leaves an ordinary Cell Range
  const whole = wholeColumns && corner.focusRowId === active?.anchorRowId
  table.setCellSelection((old) =>
    active
      ? [
          ...old.slice(0, -1),
          {
            ...(range as CellSelectionRange),
            ...corner,
            ...(whole && { wholeColumns }),
          },
        ]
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
  if (isRowNavigation(table)) return undefined
  const move = table.getFocusMoveForKey({ ...event, shiftKey: false })
  return move === "next" || move === "previous" ? undefined : move
}

function getCanSelectLeaf(column: AnyColumn) {
  const { options } = column.table as unknown as RangeTable
  return (
    !!column.accessorFn &&
    allowsCellRange(column) &&
    options.enableCellSelection !== false &&
    options.enableCellRangeSelection !== false
  )
}

// The shown columns a column or Column Group stands for, by display index.
function getSelectableIndexes(column: AnyColumn) {
  const table = column.table as unknown as RangeTable
  const indexes = table.getCellSelectionColumnIndexes()
  return column
    .getLeafColumns()
    .flatMap((leaf) => {
      const index = indexes[leaf.id]
      return index !== undefined && getCanSelectLeaf(leaf) ? [index] : []
    })
    .sort((a, b) => a - b)
}

function getIsColumnSelected(column: AnyColumn) {
  const table = column.table as unknown as RangeTable
  if (!table.getHasCellRange()) return false
  const loaded = getLoadedRowSpan(table.getRowsInDisplayOrder())
  const indexes = getSelectableIndexes(column)
  if (!loaded || !indexes.length) return false
  const { first, last } = loaded
  const bounds = table.getCellSelectionBounds()
  return indexes.every((index) => {
    let covered = 0
    // bounds never overlap
    for (const bound of bounds) {
      if (index < bound.minColumnIndex || index > bound.maxColumnIndex) continue
      covered +=
        Math.min(last, bound.maxRowIndex) -
        Math.max(first, bound.minRowIndex) +
        1
    }
    return covered === last - first + 1
  })
}

function getIsOnlyColumnSelected(column: AnyColumn) {
  if (!getIsColumnSelected(column)) return false
  const table = column.table as unknown as RangeTable
  const indexes = new Set(getSelectableIndexes(column))
  return table.getCellSelectionBounds().every((bound) => {
    for (let c = bound.minColumnIndex; c <= bound.maxColumnIndex; c++) {
      if (!indexes.has(c)) return false
    }
    return true
  })
}

// One range for each run of neighbouring columns; reordering and pinning can split a Column Group.
function getColumnRanges(column: AnyColumn): CellSelectionRange[] {
  const table = column.table as unknown as RangeTable
  // the Focused Cell keeps its row
  const rowId =
    table.getFocusPosition()?.cell.row.id ??
    table.getRowsInDisplayOrder().find((row) => row !== undefined)?.id
  if (rowId === undefined) return []
  const { columns } = getRangeCells(table)
  const ranges: CellSelectionRange[] = []
  let previous: number | undefined
  for (const index of getSelectableIndexes(column)) {
    const { id } = columns[index]!
    if (previous !== undefined && index === previous + 1) {
      ranges[ranges.length - 1]!.focusColumnId = id
    } else {
      ranges.push({
        anchorRowId: rowId,
        anchorColumnId: id,
        focusRowId: rowId,
        focusColumnId: id,
        wholeColumns: true,
      })
    }
    previous = index
  }
  return ranges
}

function selectColumn(column: AnyColumn, mode: ColumnSelectMode = "replace") {
  const table = column.table as unknown as RangeTable
  if (mode === "toggle" && getIsColumnSelected(column)) {
    unselectColumn(column)
    return
  }
  const ranges = getColumnRanges(column)
  const first = ranges[0]
  const last = ranges.at(-1)
  if (!first || !last) return
  const multiple = table.options.enableMultiCellRangeSelection !== false
  const indexes = table.getCellSelectionColumnIndexes()
  table.setCellSelection((old) => {
    const active = old[old.length - 1]
    if (mode === "extend" && active) {
      const { anchorColumnId } = active
      // through the far side of a Column Group
      const before =
        (indexes[first.anchorColumnId] ?? 0) < (indexes[anchorColumnId] ?? 0)
      const focusColumnId = before ? first.anchorColumnId : last.focusColumnId
      return [...old.slice(0, -1), { ...first, anchorColumnId, focusColumnId }]
    }
    if (!multiple) return [first]
    return mode === "toggle" ? [...old, ...ranges] : ranges
  })
}

function unselectColumn(column: AnyColumn) {
  const table = column.table as unknown as RangeTable
  if (!getIsColumnSelected(column)) return
  if (getIsOnlyColumnSelected(column)) {
    table.setCellSelection([])
    return
  }
  table.setCellSelection((old) => [
    ...old,
    ...getColumnRanges(column).map((range) => ({
      ...range,
      operation: "exclude" as const,
    })),
  ])
}

const toFocusedCell = ({
  anchorRowId,
  anchorColumnId,
}: CellSelectionRange): CellSelectionRange => ({
  anchorRowId,
  anchorColumnId,
  focusRowId: anchorRowId,
  focusColumnId: anchorColumnId,
})

function toggleCellRangeColumns(table: RangeTable) {
  const column = table.getFocusPosition()?.cell.column
  if (!column || !getCanSelectLeaf(column)) return false
  const active = table.atoms.cellSelection.get().at(-1)
  if (!active || active.operation === "exclude") {
    selectColumn(column)
    return true
  }
  const next = isWholeColumns(active)
    ? toFocusedCell(active)
    : { ...active, focusRowId: active.anchorRowId, wholeColumns: true }
  table.setCellSelection((old) => [...old.slice(0, -1), next])
  return true
}

// The first and last column a Cell Range can cover; the ones between that can't are left out of what it does.
function getOuterColumns(table: RangeTable) {
  const columns = getColumns(table).filter(getCanSelectLeaf)
  const first = columns[0]
  const last = columns.at(-1)
  return first && last && { first, last }
}

function expandCellRange(table: RangeTable, wholeColumns: boolean) {
  const outer = getOuterColumns(table)
  const row = table.getFocusPosition()?.cell.row
  if (!outer || !row) return false
  const active = table.atoms.cellSelection.get().at(-1)
  const { anchorRowId, focusRowId } =
    active && active.operation !== "exclude"
      ? active
      : { anchorRowId: row.id, focusRowId: row.id }
  const range: CellSelectionRange = {
    anchorRowId,
    anchorColumnId: outer.first.id,
    focusRowId: wholeColumns ? anchorRowId : focusRowId,
    focusColumnId: outer.last.id,
    ...((wholeColumns || active?.wholeColumns) && { wholeColumns: true }),
  }
  table.setCellSelection([range])
  return true
}

// TanStack works bounds out from the rows a range names; whole columns name only the Focused Cell's.
function wholeColumnBounds(table: RangeTable) {
  const stock = table.getCellSelectionBounds
  let cache: { deps: unknown[]; bounds: CellSelectionBounds[] } | undefined
  let trimmed:
    { from: CellSelectionBounds[]; bounds: CellSelectionBounds[] } | undefined
  return () => {
    const ranges = table.atoms.cellSelection?.get() ?? []
    if (!ranges.some(isWholeColumns)) {
      const from = stock()
      if (trimmed?.from !== from) {
        trimmed = { from, bounds: trimBounds(table, from) }
      }
      return trimmed.bounds
    }
    const deps = [
      ranges,
      table.getRowsInDisplayOrder(),
      table.getCellSelectionColumnIndexes(),
      table.getCellSelectionMergeBounds?.(),
    ]
    if (!cache || deps.some((dep, i) => dep !== cache!.deps[i])) {
      cache = { deps, bounds: getBoundsOf(table, ranges) }
    }
    return cache.bounds
  }
}

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === ""

function getCellRangeSummary(table: RangeTable): CellRangeSummary | undefined {
  if (table.getSelectedCellCount() < 2) return undefined
  const cells = getRangeCells(table)
  let count = 0
  let numericCount = 0
  let sum = 0
  let min = Infinity
  let max = -Infinity
  let column: AnyColumn | undefined | null = null
  for (const bound of table.getCellSelectionBounds()) {
    for (let r = bound.minRowIndex; r <= bound.maxRowIndex; r++) {
      for (let c = bound.minColumnIndex; c <= bound.maxColumnIndex; c++) {
        const cell = cells.shownCellAt(r, c)
        if (!cell?.getCanSelect()) continue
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
  let unpinnedCache: { deps: AnyRow[][]; rows: AnyRow[] } | undefined
  // the centre rows of every page
  const unpinned = (...deps: [AnyRow[], AnyRow[], AnyRow[]]) => {
    if (!unpinnedCache || deps.some((d, i) => d !== unpinnedCache!.deps[i])) {
      const [all, top, bottom] = deps
      const pinned = new Set([...top, ...bottom].map((row) => row.id))
      unpinnedCache = { deps, rows: all.filter((row) => !pinned.has(row.id)) }
    }
    return unpinnedCache.rows
  }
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
    const bottom = table.getBottomRows?.() ?? []
    const center = isClientPaging(table)
      ? unpinned(stock(), top, bottom)
      : (table.getCenterRows?.() ?? [])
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
  assignColumnPrototype: (prototype, table) => {
    assignPrototypeAPIs("cellRangeFeature", prototype, table, {
      column_getCanSelect: {
        fn: (column) =>
          getSelectableIndexes(column as unknown as AnyColumn).length > 0,
      },
      column_getIsSelected: {
        fn: (column) => getIsColumnSelected(column as unknown as AnyColumn),
      },
      column_getIsOnlySelected: {
        fn: (column) => getIsOnlyColumnSelected(column as unknown as AnyColumn),
      },
      column_unselect: {
        fn: (column) => unselectColumn(column as unknown as AnyColumn),
      },
      column_select: {
        fn: (column, mode?: ColumnSelectMode) =>
          selectColumn(column as unknown as AnyColumn, mode),
      },
    })
  },
  constructTableAPIs: (table) => {
    const grid = table as unknown as RangeTable
    grid.getRowsInDisplayOrder = pinnedDisplayOrder(grid)
    grid.getCellSelectionBounds = wholeColumnBounds(grid)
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
            !isWholeColumns(first) &&
            first.anchorRowId === first.focusRowId &&
            first.anchorColumnId === first.focusColumnId
          ) {
            return false
          }
          // a whole column counts even when it is one cell high
          const enough = ranges.some(isWholeColumns) ? 1 : 2
          return grid.getSelectedCellCount() >= enough
        },
      },
      table_getCellRangeMoveForKey: {
        fn: (event: FocusKeyEvent) => getCellRangeMoveForKey(grid, event),
      },
      table_extendCellRange: {
        fn: (move: FocusMove, options?: FocusMoveOptions) =>
          extendCellRange(grid, move, options),
      },
      table_toggleCellRangeColumns: { fn: () => toggleCellRangeColumns(grid) },
      table_expandCellRangeToRows: { fn: () => expandCellRange(grid, false) },
      table_expandCellRangeToAll: { fn: () => expandCellRange(grid, true) },
      table_getCellRangeSummary: {
        fn: () => getCellRangeSummary(grid),
        memoDeps: () => [
          grid.getCellSelectionBounds(),
          grid.getRowsInDisplayOrder(),
          grid.getCellSelectionColumnIndexes(),
        ],
      },
    })
  },
}
