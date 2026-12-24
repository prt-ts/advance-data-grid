import {
  assignTableAPIs,
  setStateSlice,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import { keepClientPage } from "@/headless/client-paging-feature"
import type { DataGridLayout } from "@/headless/grid-layout-feature"
import { getActiveViewId } from "@/headless/saved-views-feature"
import { keepServerPage } from "@/headless/server-row-model-feature"
import {
  onStateCleared,
  storeState,
  takeFromDatabase,
  takeFromMemory,
  type RememberedScroll,
  type RememberedState,
} from "@/headless/remembered-state-store"

export interface DataGridRememberState {
  /** Tells this Grid's state from other Grids'; add the user's id on a shared computer. */
  key: string
  /** Milliseconds a stored state can be used; default 30 minutes. */
  expiresAfter?: number
  /** `"always"` (default) remembers however the user leaves; `"marked"` only after `grid.markReturn()`. */
  when?: "always" | "marked"
}

export interface TableOptions_RememberState {
  /** Brings the user back to where they were when they leave the page and return in the same browser tab: filters, search, sort, layout, page, open groups, scroll position and focused cell. Give each Grid its own key. Kept in the browser's IndexedDB and used once, within 30 minutes. */
  rememberState?: string | DataGridRememberState | false
}

export interface Table_RememberState {
  /** With `rememberState`'s `when: "marked"`: call it just before you navigate to an edit or view page, so the Grid is restored when the user comes back. */
  markReturn: () => void
  /** Whether the Grid still looks for a remembered state and shows its skeleton. */
  getIsWaitingForState: () => boolean
  /** Whether a remembered state is in use but its rows and scroll position aren't on screen yet. */
  getIsRestoringState: () => boolean
  /** The scroll position to go back to once there are rows. */
  getScrollToRestore: () => RememberedScroll | undefined
  /** Ends the restore: the scroll position is reached, or the user moved on. */
  finishRestoringState: () => void
  /** Sets how the scroll position is read when the state is stored. */
  setScrollReader: (read: () => RememberedScroll) => void
  /** Stores the state soon, after a change the Grid's own state doesn't show. */
  rememberStateSoon: () => void
  /** Restores a remembered state and starts remembering; `useDataGrid` calls it. Returns a function that stores the state on leaving. */
  openRememberedState: () => () => void
  /** For `useSyncExternalStore`: called when the search for a state or the restore ends. */
  subscribeRememberedState: (listener: () => void) => () => void
  getRememberedStateVersion: () => number
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    rememberStateFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rememberStateFeature: TableOptions_RememberState
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rememberStateFeature: Table_RememberState
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

const defaultExpiry = 30 * 60 * 1000
const saveDelay = 500
// a browser that keeps IndexedDB waiting must not hold the Grid up
const longestWait = 1000
const rememberedSlices = ["globalFilter", "pagination", "expanded"]

interface RememberTable {
  _reactivity: { batch: (fn: () => void) => void }
  options: TableOptions_RememberState
  initialState: Record<string, unknown>
  atoms: Record<string, { get: () => unknown } | undefined>
  store: { subscribe: (listener: () => void) => { unsubscribe: () => void } }
  getLayout: () => DataGridLayout
  setLayout: (layout: DataGridLayout) => void
  getFocusedCell?: () =>
    { row: { id: string }; column: { id: string } } | undefined
  resumeView?: (viewId: string | null) => void
}

interface Store {
  waiting: boolean
  /** Between mount and unmount. */
  mounted: boolean
  search?: Promise<void>
  /** `clearRememberedState` was called: nothing is stored until the Grid opens again. */
  cleared: boolean
  /** `markReturn` was called since the Grid opened. */
  marked: boolean
  restoring: boolean
  scroll?: RememberedScroll
  readScroll?: () => RememberedScroll
  timer?: ReturnType<typeof setTimeout>
  /** Stores a waiting change when a page load starts. */
  onUnload?: () => void
  version: number
  listeners: Set<() => void>
}

const stores = new WeakMap<object, Store>()

function settingsOf(table: RememberTable) {
  const { rememberState } = table.options
  if (!rememberState) return undefined
  const {
    key,
    expiresAfter = defaultExpiry,
    when = "always",
  }: DataGridRememberState = typeof rememberState === "string"
    ? { key: rememberState }
    : rememberState
  return { key, expiresAfter, when }
}

function storeOf(table: RememberTable) {
  let store = stores.get(table)
  if (!store) {
    store = {
      waiting: settingsOf(table) !== undefined,
      mounted: false,
      cleared: false,
      marked: false,
      restoring: false,
      version: 0,
      listeners: new Set(),
    }
    stores.set(table, store)
  }
  return store
}

function notify(store: Store) {
  store.version++
  for (const listener of store.listeners) listener()
}

function readState(table: RememberTable, store: Store): RememberedState {
  const slices: Record<string, unknown> = {}
  for (const key of rememberedSlices) {
    if (key in table.initialState) slices[key] = table.atoms[key]?.get()
  }
  const cell = table.getFocusedCell?.()
  if (cell) {
    const at = { rowId: cell.row.id, columnId: cell.column.id }
    slices.cellSelection = [
      {
        anchorRowId: at.rowId,
        anchorColumnId: at.columnId,
        focusRowId: at.rowId,
        focusColumnId: at.columnId,
      },
    ]
  }
  return {
    layout: table.getLayout(),
    slices,
    viewId: getActiveViewId(table),
    // left before the rows came: the place to go to is still the old one
    scroll: store.restoring ? store.scroll : store.readScroll?.(),
  }
}

function save(table: RememberTable, store: Store, leaving: boolean) {
  clearTimeout(store.timer)
  store.timer = undefined
  if (store.onUnload) window.removeEventListener("beforeunload", store.onUnload)
  const settings = settingsOf(table)
  if (!settings || store.waiting || store.cleared) return
  if (settings.when === "marked" && !store.marked) return
  const { key, expiresAfter } = settings
  storeState(key, readState(table, store), expiresAfter, { leaving })
}

function saveSoon(table: RememberTable, store: Store) {
  if (!store.mounted || store.waiting || store.timer) return
  store.onUnload ??= () => save(table, store, false)
  store.timer = setTimeout(store.onUnload, saveDelay)
  // only while a change waits: always listening keeps some browsers from caching the page
  window.addEventListener("beforeunload", store.onUnload)
}

function restore(
  anyTable: object,
  table: RememberTable,
  store: Store,
  state: RememberedState
) {
  store.restoring = true
  store.scroll = state.scroll
  table._reactivity.batch(() => {
    table.resumeView?.(state.viewId)
    table.setLayout(state.layout)
    for (const [key, value] of Object.entries(state.slices)) {
      if (key in table.initialState && value !== undefined) {
        setStateSlice(anyTable as never, key as never, value as never)
      }
    }
  })
  keepClientPage(anyTable)
  keepServerPage(anyTable)
}

function open(anyTable: object, table: RememberTable, store: Store) {
  const settings = settingsOf(table)
  if (!settings) {
    store.waiting = false
    return
  }
  const finish = (state: RememberedState | undefined) => {
    if (!store.waiting) return
    store.waiting = false
    if (state) restore(anyTable, table, store, state)
    notify(store)
  }
  const { key, expiresAfter } = settings
  const kept = takeFromMemory(key)
  // also drops the stored copy: a state is used once
  const stored = takeFromDatabase(key)
  if (!store.waiting) return
  if (kept) {
    finish(kept)
    return
  }
  // Strict Mode opens twice; the first search already took the state
  if (store.search) return
  const timeout = setTimeout(() => finish(undefined), longestWait)
  store.search = stored.then((state) => {
    clearTimeout(timeout)
    // left while searching: keep the state for the next visit
    if (state && !store.mounted) {
      storeState(key, state, expiresAfter, { leaving: true })
    } else finish(state)
  })
}

export const rememberStateFeature: TableFeature = {
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as RememberTable
    assignTableAPIs("rememberStateFeature", anyTable, {
      table_markReturn: {
        fn: () => {
          const store = storeOf(table)
          store.marked = true
          save(table, store, false)
        },
      },
      table_getIsWaitingForState: { fn: () => storeOf(table).waiting },
      table_getIsRestoringState: { fn: () => storeOf(table).restoring },
      table_getScrollToRestore: { fn: () => storeOf(table).scroll },
      table_finishRestoringState: {
        fn: () => {
          const store = storeOf(table)
          if (!store.restoring) return
          store.restoring = false
          store.scroll = undefined
          notify(store)
        },
      },
      table_setScrollReader: {
        fn: (read: () => RememberedScroll) => {
          storeOf(table).readScroll = read
        },
      },
      table_rememberStateSoon: { fn: () => saveSoon(table, storeOf(table)) },
      table_openRememberedState: {
        fn: () => {
          const store = storeOf(table)
          store.mounted = true
          store.cleared = false
          store.marked = false
          open(anyTable, table, store)
          if (!settingsOf(table)) {
            return () => {
              store.mounted = false
            }
          }
          const changes = table.store.subscribe(() => saveSoon(table, store))
          const stopClearing = onStateCleared((key) => {
            if (key === undefined || key === settingsOf(table)?.key) {
              store.cleared = true
            }
          })
          // the last chance before a page load; later saves may not finish
          const onHide = () => {
            if (document.visibilityState === "hidden") save(table, store, false)
          }
          const onPageHide = () => save(table, store, false)
          document.addEventListener("visibilitychange", onHide)
          window.addEventListener("pagehide", onPageHide)
          return () => {
            changes.unsubscribe()
            document.removeEventListener("visibilitychange", onHide)
            window.removeEventListener("pagehide", onPageHide)
            save(table, store, true)
            stopClearing()
            store.mounted = false
          }
        },
      },
      table_subscribeRememberedState: {
        fn: (listener: () => void) => {
          const { listeners } = storeOf(table)
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
      table_getRememberedStateVersion: { fn: () => storeOf(table).version },
    })
  },
}
