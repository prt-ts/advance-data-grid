import {
  assignPrototypeAPIs,
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"
import {
  column_getSize,
  header_getSize,
  header_getStart,
  table_getCenterTotalSize,
  table_getColumnOffsets,
  table_getEndTotalSize,
  table_getStartTotalSize,
  table_getTotalSize,
} from "@tanstack/react-table/static-functions"

export interface TableOptions_ColumnFill {
  /** Widens columns to share spare width when the Grid is wider than its columns (default true). Columns the user or `columnSizing` sized keep their width. */
  fillWidth?: boolean
}

export interface Table_ColumnFill {
  /** Tells the Grid how wide its visible area is; the virtualizer calls it. */
  setAvailableWidth: (width: number) => void
  /** Width in pixels the columns can fill. */
  getAvailableWidth: () => number
  /** Calls `listener` when the available width changes; returns a function that stops it. */
  subscribeAvailableWidth: (listener: () => void) => () => void
  /** Keeps the current widths of the columns before this one while it is resized, so its edge stays under the pointer. */
  holdColumnsBefore: (columnId: string) => void
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    columnFillFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnFillFeature: TableOptions_ColumnFill
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    columnFillFeature: Table_ColumnFill
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

type Sizing = Record<string, number>
interface FillColumn {
  id: string
  table: FillTable
  columnDef: {
    size?: number
    minSize?: number
    maxSize?: number
    enableResizing?: boolean
  }
}
interface FillTable extends Table_ColumnFill {
  options: TableOptions_ColumnFill & { columns: unknown }
  atoms: { columnSizing?: { get: () => Sizing } }
  getStartVisibleLeafColumns?: () => FillColumn[]
  getCenterVisibleLeafColumns?: () => FillColumn[]
  getEndVisibleLeafColumns?: () => FillColumn[]
  getAllFlatColumns: () => FillColumn[]
  getHeaderGroups: () => unknown
}

const noWidths: ReadonlyMap<string, number> = new Map()

interface FillState {
  width: number
  listeners: Set<() => void>
  /** Widths held during and after a resize, until the available width changes. */
  held: ReadonlyMap<string, number>
  configured: WeakMap<object, number | undefined>
  deps: unknown[]
  widths: ReadonlyMap<string, number>
}

const states = new WeakMap<object, FillState>()

function fillState(table: FillTable) {
  let state = states.get(table)
  if (!state) {
    state = {
      width: 0,
      listeners: new Set(),
      held: noWidths,
      configured: new WeakMap(),
      deps: [],
      widths: noWidths,
    }
    states.set(table, state)
  }
  return state
}

export interface FillItem {
  id: string
  size: number
  max: number
  flexible: boolean
}

/** Shares `width` minus the columns' total among the flexible ones, by size and up to their maximum; whole pixels. */
export function fillColumnWidths(
  items: FillItem[],
  width: number
): ReadonlyMap<string, number> {
  const total = items.reduce((sum, item) => sum + item.size, 0)
  let spare = Math.floor(width) - total
  if (spare < 1) return noWidths
  const widths = new Map<string, number>()
  let open = items.filter((item) => item.flexible && item.size < item.max)
  while (open.length) {
    const basis = open.reduce((sum, item) => sum + item.size, 0)
    const grown = (item: FillItem) =>
      item.size + (basis ? (spare * item.size) / basis : spare / open.length)
    const full = open.filter((item) => grown(item) >= item.max)
    if (!full.length) {
      let exact = 0
      let used = 0
      for (const item of open) {
        exact += grown(item)
        const size = Math.round(exact) - used
        used += size
        widths.set(item.id, size)
      }
      break
    }
    for (const item of full) {
      widths.set(item.id, item.max)
      spare -= item.max - item.size
    }
    open = open.filter((item) => !full.includes(item))
  }
  return widths
}

function visibleColumns(table: FillTable) {
  return [
    ...(table.getStartVisibleLeafColumns?.() ?? []),
    ...(table.getCenterVisibleLeafColumns?.() ?? []),
    ...(table.getEndVisibleLeafColumns?.() ?? []),
  ]
}

function getFillWidths(table: FillTable) {
  const state = fillState(table)
  if (!state.width || table.options.fillWidth === false) return noWidths
  const sizing = table.atoms.columnSizing?.get() ?? {}
  const deps = [
    state.width,
    state.held,
    sizing,
    table.options.columns,
    table.getStartVisibleLeafColumns?.(),
    table.getCenterVisibleLeafColumns?.(),
    table.getEndVisibleLeafColumns?.(),
  ]
  if (
    deps.length === state.deps.length &&
    deps.every((dep, i) => dep === state.deps[i])
  ) {
    return state.widths
  }
  const items = visibleColumns(table).map((column): FillItem => {
    const { minSize = 20, maxSize = Number.MAX_SAFE_INTEGER } = column.columnDef
    const chosen = Object.hasOwn(sizing, column.id)
      ? sizing[column.id]
      : undefined
    const held = chosen === undefined ? state.held.get(column.id) : undefined
    const size = chosen ?? held ?? state.configured.get(column) ?? 150
    return {
      id: column.id,
      size: Math.min(Math.max(minSize, size), maxSize),
      max: maxSize,
      flexible:
        chosen === undefined &&
        held === undefined &&
        column.columnDef.enableResizing !== false,
    }
  })
  const widths = new Map(fillColumnWidths(items, state.width))
  const sized = (id: string) => widths.has(id) || Object.hasOwn(sizing, id)
  for (const [id, size] of state.held) if (!sized(id)) widths.set(id, size)
  state.deps = deps
  state.widths = widths
  return widths
}

// `columnDef.size` answers with the filled width, so every size calculation in TanStack sees it
function installFill(column: FillColumn) {
  const { configured } = fillState(column.table)
  if (configured.has(column)) return
  const { size } = column.columnDef
  configured.set(column, size)
  Object.defineProperty(column.columnDef, "size", {
    configurable: true,
    enumerable: true,
    get: () => getFillWidths(column.table).get(column.id) ?? size,
  })
}

export const columnFillFeature: TableFeature = {
  initColumnInstanceData: (column) =>
    installFill(column as unknown as FillColumn),
  assignColumnPrototype: (prototype, table) => {
    const grid = table as unknown as FillTable
    assignPrototypeAPIs("columnFillFeature", prototype, table, {
      column_getSize: {
        fn: (column) => column_getSize(column),
        memoDeps: (column) => [
          grid.options.columns,
          grid.atoms.columnSizing?.get(),
          getFillWidths(grid).get(column.id),
        ],
      },
    })
  },
  assignHeaderPrototype: (prototype, table) => {
    assignPrototypeAPIs("columnFillFeature", prototype, table, {
      header_getSize: { fn: (header) => header_getSize(header) },
      header_getStart: { fn: (header) => header_getStart(header) },
    })
  },
  constructTableAPIs: (table) => {
    const grid = table as unknown as FillTable
    const sizes = () => [
      grid.options.columns,
      grid.atoms.columnSizing?.get(),
      getFillWidths(grid),
      grid.getHeaderGroups(),
    ]
    assignTableAPIs("columnFillFeature", table, {
      table_getColumnOffsets: {
        fn: () => table_getColumnOffsets(table),
        memoDeps: sizes,
      },
      table_getTotalSize: {
        fn: () => table_getTotalSize(table),
        memoDeps: sizes,
      },
      table_getStartTotalSize: {
        fn: () => table_getStartTotalSize(table),
        memoDeps: sizes,
      },
      table_getCenterTotalSize: {
        fn: () => table_getCenterTotalSize(table),
        memoDeps: sizes,
      },
      table_getEndTotalSize: {
        fn: () => table_getEndTotalSize(table),
        memoDeps: sizes,
      },
      table_getAvailableWidth: { fn: () => fillState(grid).width },
      table_setAvailableWidth: {
        fn: (width: number) => {
          const state = fillState(grid)
          if (state.width === width) return
          state.width = width
          state.held = noWidths
          for (const listener of state.listeners) listener()
        },
      },
      table_subscribeAvailableWidth: {
        fn: (listener: () => void) => {
          const { listeners } = fillState(grid)
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
      },
      table_holdColumnsBefore: {
        fn: (columnId: string) => {
          const state = fillState(grid)
          const filled = getFillWidths(grid)
          if (!filled.size) return
          const held = new Map<string, number>()
          for (const column of visibleColumns(grid)) {
            if (column.id === columnId) break
            const width = filled.get(column.id)
            if (width !== undefined) held.set(column.id, width)
          }
          state.held = held
        },
      },
    })
    for (const column of grid.getAllFlatColumns()) installFill(column)
  },
}
