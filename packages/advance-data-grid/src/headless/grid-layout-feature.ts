import {
  assignTableAPIs,
  getInitialTableState,
  setStateSlice,
  type ColumnFiltersState,
  type ColumnOrderState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type GroupingState,
  type RowData,
  type SortingState,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { getColumnDefId, type ColumnDefLike } from "@/headless/column-def-ids"

/** A saved Grid layout: plain JSON, keyed by state slice. Capabilities add their own keys. */
export interface DataGridLayout {
  columnOrder?: ColumnOrderState
  columnSizing?: ColumnSizingState
  columnVisibility?: ColumnVisibilityState
  columnPinning?: ColumnPinningState
  sorting?: SortingState
  columnFilters?: ColumnFiltersState
  grouping?: GroupingState
  [key: string]: unknown
}

export interface LayoutStateContext {
  /** Ids of every column (leaf and group) the Grid has now. */
  columnIds: ReadonlySet<string>
}

export interface LayoutStateEntry {
  /** State value to JSON; the value as-is when omitted. */
  save?: (value: unknown) => unknown
  /** Saved JSON back to state, dropping columns that no longer exist; `undefined` skips the slice. */
  restore?: (saved: unknown, context: LayoutStateContext) => unknown
}

/** A feature adds state slices to the saved layout by defining `layoutState` next to its TanStack hooks. */
export interface LayoutStateProvider {
  layoutState?: Record<string, LayoutStateEntry>
}

export interface TableOptions_GridLayout {
  /** Layout restored when the Grid is created (read once); controlled slices ignore it. */
  initialLayout?: DataGridLayout | null
  /** Called with the whole layout whenever a part of it changes. */
  onLayoutChange?: (layout: DataGridLayout) => void
}

export interface Table_GridLayout {
  /** The current layout as JSON-safe data, for `setLayout` or `initialLayout`. */
  getLayout: () => DataGridLayout
  /** Applies a saved layout through each slice's `on*Change`; unknown columns are ignored. */
  setLayout: (layout: DataGridLayout) => void
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    gridLayoutFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridLayoutFeature: TableOptions_GridLayout
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridLayoutFeature: Table_GridLayout
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** Restores `string[]` of column ids. */
export function restoreColumnIdList(
  saved: unknown,
  { columnIds }: LayoutStateContext
): string[] | undefined {
  if (!Array.isArray(saved)) return undefined
  return saved.filter(
    (id): id is string => typeof id === "string" && columnIds.has(id)
  )
}

/** Restores a record keyed by column id. */
export function restoreColumnRecord(
  saved: unknown,
  { columnIds }: LayoutStateContext
): Record<string, unknown> | undefined {
  if (!isRecord(saved)) return undefined
  return Object.fromEntries(
    Object.entries(saved).filter(([id]) => columnIds.has(id))
  )
}

/** Restores a list of `{ id, ... }` entries keyed by column id. */
export function restoreColumnEntryList(
  saved: unknown,
  { columnIds }: LayoutStateContext
): unknown[] | undefined {
  if (!Array.isArray(saved)) return undefined
  return saved.filter(
    (entry) =>
      isRecord(entry) && typeof entry.id === "string" && columnIds.has(entry.id)
  )
}

const builtInLayoutState: Record<string, LayoutStateEntry> = {
  columnOrder: { restore: restoreColumnIdList },
  columnSizing: { restore: restoreColumnRecord },
  columnVisibility: { restore: restoreColumnRecord },
  columnPinning: {
    restore: (saved, context) =>
      isRecord(saved)
        ? {
            start: restoreColumnIdList(saved.start, context) ?? [],
            end: restoreColumnIdList(saved.end, context) ?? [],
          }
        : undefined,
  },
  sorting: { restore: restoreColumnEntryList },
  columnFilters: { restore: restoreColumnEntryList },
  grouping: { restore: restoreColumnIdList },
}

function getLayoutEntries(
  features: Record<string, LayoutStateProvider>,
  stateKeys: ReadonlySet<string>
) {
  const entries = new Map<string, LayoutStateEntry>()
  for (const feature of Object.values(features)) {
    for (const [key, entry] of Object.entries(feature.layoutState ?? {})) {
      if (stateKeys.has(key)) entries.set(key, entry)
    }
  }
  return entries
}

function restoreLayout(
  entries: Map<string, LayoutStateEntry>,
  layout: DataGridLayout,
  context: LayoutStateContext
) {
  const state: Record<string, unknown> = {}
  if (!isRecord(layout)) return state
  for (const [key, entry] of entries) {
    if (!(key in layout)) continue
    const value = entry.restore
      ? entry.restore(layout[key], context)
      : layout[key]
    if (value !== undefined) state[key] = value
  }
  return state
}

function getColumnDefIds(
  defs: readonly ColumnDefLike[],
  ids = new Set<string>()
) {
  for (const def of defs) {
    const id = getColumnDefId(def)
    if (id !== undefined) ids.add(id)
    if (def.columns) getColumnDefIds(def.columns, ids)
  }
  return ids
}

/** The initial state an `initialLayout` adds, for `useDataGrid` to merge before the table is built. */
export function getInitialLayoutState(
  features: TableFeatures,
  options: {
    columns: readonly unknown[]
    initialLayout?: DataGridLayout | null
  }
): Record<string, unknown> {
  if (!options.initialLayout) return {}
  const stateKeys = new Set(Object.keys(getInitialTableState(features)))
  return restoreLayout(
    getLayoutEntries(
      features as Record<string, LayoutStateProvider>,
      stateKeys
    ),
    options.initialLayout,
    { columnIds: getColumnDefIds(options.columns as ColumnDefLike[]) }
  )
}

interface LayoutTable {
  _features: Record<string, LayoutStateProvider>
  _reactivity: { batch: (fn: () => void) => void }
  initialState: Record<string, unknown>
  options: TableOptions_GridLayout
  atoms: Record<string, { get: () => unknown; source?: { get: () => unknown } }>
  store: {
    state: Record<string, unknown>
    subscribe: (listener: () => void) => { unsubscribe: () => void }
  }
  getAllFlatColumns: () => { id: string }[]
}

const layoutEntries = (table: LayoutTable) =>
  getLayoutEntries(table._features, new Set(Object.keys(table.initialState)))

function getLayout(table: LayoutTable): DataGridLayout {
  const layout: DataGridLayout = {}
  for (const [key, entry] of layoutEntries(table)) {
    const atom = table.atoms[key]
    const value = (atom?.source ?? atom)?.get()
    layout[key] = entry.save ? entry.save(value) : value
  }
  return layout
}

const sortKeys = (_: string, value: unknown) =>
  isRecord(value)
    ? Object.fromEntries(
        Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))
      )
    : value

function comparable(key: string, value: unknown) {
  // a column shown again is stored as `true`
  if (key === "columnVisibility" && isRecord(value)) {
    value = Object.fromEntries(
      Object.entries(value).filter(([, visible]) => visible === false)
    )
  }
  return JSON.stringify(value, sortKeys)
}

/** Whether the Grid already looks as `setLayout(layout)` would make it. */
export function isCurrentLayout(
  anyTable: unknown,
  layout: DataGridLayout
): boolean {
  const table = anyTable as LayoutTable
  const entries = layoutEntries(table)
  const current = getLayout(table)
  const next = restoreLayout(entries, layout, {
    columnIds: new Set(table.getAllFlatColumns().map((column) => column.id)),
  })
  return Object.entries(next).every(([key, value]) => {
    const { save } = entries.get(key)!
    return (
      comparable(key, save ? save(value) : value) ===
      comparable(key, current[key])
    )
  })
}

/** Calls `onLayoutChange` whenever a layout slice changes; returns the unsubscribe. */
export function subscribeToLayoutChanges(anyTable: unknown): () => void {
  const table = anyTable as LayoutTable
  const entries = [...layoutEntries(table).keys()]
  let previous = entries.map((key) => table.store.state[key])
  const subscription = table.store.subscribe(() => {
    const next = entries.map((key) => table.store.state[key])
    if (next.every((value, i) => value === previous[i])) return
    previous = next
    table.options.onLayoutChange?.(getLayout(table))
  })
  return () => subscription.unsubscribe()
}

export const gridLayoutFeature: TableFeature & LayoutStateProvider = {
  layoutState: builtInLayoutState,
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as LayoutTable
    assignTableAPIs("gridLayoutFeature", anyTable, {
      table_getLayout: { fn: () => getLayout(table) },
      table_setLayout: {
        fn: (layout: DataGridLayout) => {
          const columnIds = new Set(
            table.getAllFlatColumns().map((column) => column.id)
          )
          const state = restoreLayout(layoutEntries(table), layout, {
            columnIds,
          })
          table._reactivity.batch(() => {
            for (const [key, value] of Object.entries(state)) {
              setStateSlice(anyTable, key as never, value as never)
            }
          })
        },
      },
    })
  },
}
