import {
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from "@tanstack/react-table"

import {
  isCurrentLayout,
  type DataGridLayout,
} from "@/headless/grid-layout-feature"

/** A layout the user saved under a name. Plain JSON. */
export interface DataGridView {
  id: string
  name: string
  layout: DataGridLayout
}

/** What `getViews` returns and `setViews` receives. Plain JSON. */
export interface DataGridViews {
  views: DataGridView[]
  /** The view the Grid opens with; its original layout when left out. */
  defaultViewId?: string | null
}

export type DataGridViewsState = "loading" | "loaded" | "failed"
export type DataGridViewsSaveState = "saved" | "saving" | "failed"

export interface TableOptions_SavedViews {
  /** Loads the saved views when the Grid is created, and again on a retry. `<DataGrid>` shows its skeleton until then and opens with the default view, or with its original layout if this fails; rows load meanwhile. */
  getViews?: () =>
    DataGridViews | null | undefined | Promise<DataGridViews | null | undefined>
  /** Milliseconds the Grid waits for `getViews` before it opens with its original layout; default 5000, `Infinity` for no limit. Views that arrive later are listed, not applied. */
  viewsTimeout?: number
  /** Stores all the views after they change; changes made while it runs go together in one more call; users can't save views without it. */
  setViews?: (views: DataGridViews) => void | Promise<void>
}

export interface Table_SavedViews {
  /** The saved views, in the order the panel lists them. */
  getSavedViews: () => DataGridView[]
  /** The view in use, or `null` for the original layout. */
  getActiveView: () => DataGridView | null
  /** The view the Grid opens with, or `null` for the original layout. */
  getDefaultView: () => DataGridView | null
  /** Whether the layout differs from the active view, or from the original layout without one. */
  getIsViewChanged: () => boolean
  /** Where the views are: on their way, ready, or failed to load. */
  getViewsState: () => DataGridViewsState
  /** Whether the last `setViews` is done, still running, or failed. */
  getViewsSaveState: () => DataGridViewsSaveState
  /** Whether the Grid still waits for its first view and shows its skeleton. */
  getIsWaitingForViews: () => boolean
  /** Whether views can be saved: `setViews` is set, and loading them didn't fail. */
  getCanSaveViews: () => boolean
  /** Marks a view as the active one without applying its layout, for a Grid that goes back to where the user was. */
  resumeView: (viewId: string | null) => void
  /** Shows a view, or the original layout for `null`. */
  applyView: (viewId: string | null) => void
  /** Saves the current layout as a new view and makes it the active one. */
  saveView: (name: string) => void
  /** Saves the current layout into a view: the active one when no id is given. */
  updateView: (viewId?: string) => void
  renameView: (viewId: string, name: string) => void
  /** Moves a view to another place in the list, counted from 0. */
  moveView: (viewId: string, index: number) => void
  /** Makes the Grid open with a view, or with its original layout for `null`. */
  setDefaultView: (viewId: string | null) => void
  /** Removes a view; the layout stays as it is. */
  deleteView: (viewId: string) => void
  /** Calls `getViews` again after it failed; the layout stays as it is. */
  retryLoadingViews: () => void
  /** Calls `setViews` again after it failed. */
  retrySavingViews: () => void
  /** Starts the first load; `useDataGrid` calls it. Returns a function that ignores the result. */
  openViews: () => () => void
  /** For `useSyncExternalStore`: called when the views or their states change. */
  subscribeViews: (listener: () => void) => () => void
  /** Goes up each time the views or their states change. */
  getViewsVersion: () => number
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    savedViewsFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    savedViewsFeature: TableOptions_SavedViews
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    savedViewsFeature: Table_SavedViews
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface ViewsTable {
  options: TableOptions_SavedViews
  getLayout: () => DataGridLayout
  setLayout: (layout: DataGridLayout) => void
}

interface ViewsStore {
  views: DataGridView[]
  activeViewId: string | null
  defaultViewId: string | null
  state: DataGridViewsState
  saveState: DataGridViewsSaveState
  /** Changed again while `setViews` was running. */
  saveAgain: boolean
  /** The first load is over, whether it worked or not. */
  opened: boolean
  originalLayout?: DataGridLayout
  /** The view to mark as active once views arrive, in place of the default one. */
  resumed?: { viewId: string | null }
  /** The load whose result counts. */
  load?: object
  version: number
  listeners: Set<() => void>
}

const stores = new WeakMap<object, ViewsStore>()

function storeOf(table: ViewsTable): ViewsStore {
  let store = stores.get(table)
  if (!store) {
    const waits = Boolean(table.options.getViews)
    store = {
      views: [],
      activeViewId: null,
      defaultViewId: null,
      state: waits ? "loading" : "loaded",
      saveState: "saved",
      saveAgain: false,
      opened: !waits,
      version: 0,
      listeners: new Set(),
    }
    stores.set(table, store)
  }
  return store
}

function notify(store: ViewsStore) {
  store.version++
  for (const listener of store.listeners) listener()
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const isView = (value: unknown): value is DataGridView =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  isRecord(value.layout)

function readViews(result: unknown): Required<DataGridViews> {
  if (result === null || result === undefined) {
    return { views: [], defaultViewId: null }
  }
  if (!isRecord(result) || !Array.isArray(result.views)) {
    throw new TypeError("getViews must return { views: [...] }")
  }
  const views = result.views.filter(isView)
  const found = views.find(({ id }) => id === result.defaultViewId)
  return { views, defaultViewId: found?.id ?? null }
}

function originalLayoutOf(table: ViewsTable, store: ViewsStore) {
  store.originalLayout ??= table.getLayout()
  return store.originalLayout
}

const findView = (store: ViewsStore, viewId: string | null) =>
  store.views.find(({ id }) => id === viewId) ?? null

// a view may leave parts out; those go back to the original
const layoutOf = (table: ViewsTable, store: ViewsStore) => ({
  ...originalLayoutOf(table, store),
  ...findView(store, store.activeViewId)?.layout,
})

function loadViews(table: ViewsTable, store: ViewsStore, open: boolean) {
  const { getViews } = table.options
  if (!getViews) return
  const load = {}
  store.load = load
  store.state = "loading"
  const { viewsTimeout = 5000 } = table.options
  if ((open || store.resumed) && Number.isFinite(viewsTimeout)) {
    setTimeout(() => {
      if (store.load !== load || store.state !== "loading") return
      store.state = "failed"
      store.opened = true
      notify(store)
    }, viewsTimeout)
  }
  Promise.resolve()
    .then(getViews)
    .then((result) => {
      if (store.load !== load) return
      const { views, defaultViewId } = readViews(result)
      store.views = views
      store.defaultViewId = defaultViewId
      // late: the user may have started working
      const apply = open && !store.opened
      const activeViewId = store.resumed
        ? store.resumed.viewId
        : apply
          ? defaultViewId
          : null
      store.activeViewId = findView(store, activeViewId)?.id ?? null
      store.state = "loaded"
      if (apply && defaultViewId !== null)
        table.setLayout(layoutOf(table, store))
    })
    .catch(() => {
      if (store.load !== load) return
      store.state = "failed"
      store.views = []
      store.activeViewId = null
      store.defaultViewId = null
    })
    .then(() => {
      if (store.load !== load) return
      store.opened = true
      notify(store)
    })
}

/** The active view's id, also while the views that hold it still load. */
export function getActiveViewId(table: object) {
  const store = stores.get(table)
  if (!store) return null
  return store.state !== "loaded" && store.resumed
    ? store.resumed.viewId
    : store.activeViewId
}

const canSave = (table: ViewsTable, store: ViewsStore) =>
  Boolean(table.options.setViews) && store.state === "loaded"

// one `setViews` at a time, so an older save can't finish last
function storeViews(table: ViewsTable, store: ViewsStore) {
  if (canSave(table, store)) {
    if (store.saveState === "saving") {
      store.saveAgain = true
    } else {
      store.saveState = "saving"
      const { views, defaultViewId } = store
      const finish = (saveState: DataGridViewsSaveState) => {
        store.saveState = saveState
        const again = store.saveAgain
        store.saveAgain = false
        if (again) storeViews(table, store)
        else notify(store)
      }
      Promise.resolve()
        .then(() => table.options.setViews?.({ views, defaultViewId }))
        .then(
          () => finish("saved"),
          () => finish("failed")
        )
    }
  }
  notify(store)
}

const newId = () =>
  `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export const savedViewsFeature: TableFeature = {
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as ViewsTable
    const change = (edit: (store: ViewsStore) => void) => {
      const store = storeOf(table)
      if (!canSave(table, store)) return
      edit(store)
      storeViews(table, store)
    }
    const edit = (viewId: string, next: Partial<DataGridView>) =>
      change((store) => {
        store.views = store.views.map((view) =>
          view.id === viewId ? { ...view, ...next } : view
        )
      })
    assignTableAPIs("savedViewsFeature", anyTable, {
      table_getSavedViews: { fn: () => storeOf(table).views },
      table_getActiveView: {
        fn: () => {
          const store = storeOf(table)
          return findView(store, store.activeViewId)
        },
      },
      table_getDefaultView: {
        fn: () => {
          const store = storeOf(table)
          return findView(store, store.defaultViewId)
        },
      },
      table_getIsViewChanged: {
        fn: () => !isCurrentLayout(table, layoutOf(table, storeOf(table))),
      },
      table_getViewsState: { fn: () => storeOf(table).state },
      table_getViewsSaveState: { fn: () => storeOf(table).saveState },
      table_getIsWaitingForViews: { fn: () => !storeOf(table).opened },
      table_getCanSaveViews: { fn: () => canSave(table, storeOf(table)) },
      table_resumeView: {
        fn: (viewId: string | null) => {
          const store = storeOf(table)
          originalLayoutOf(table, store)
          if (store.state === "loaded") {
            store.activeViewId = findView(store, viewId)?.id ?? null
          } else store.resumed = { viewId }
          store.opened = true
          notify(store)
        },
      },
      table_applyView: {
        fn: (viewId: string | null) => {
          const store = storeOf(table)
          if (viewId !== null && !findView(store, viewId)) return
          store.resumed = undefined
          store.activeViewId = viewId
          table.setLayout(layoutOf(table, store))
          notify(store)
        },
      },
      table_saveView: {
        fn: (name: string) =>
          change((store) => {
            const view = { id: newId(), name, layout: table.getLayout() }
            store.views = [...store.views, view]
            store.activeViewId = view.id
          }),
      },
      table_updateView: {
        fn: (viewId?: string) => {
          const id = viewId ?? storeOf(table).activeViewId
          if (id !== null) edit(id, { layout: table.getLayout() })
        },
      },
      table_renameView: {
        fn: (viewId: string, name: string) => edit(viewId, { name }),
      },
      table_moveView: {
        fn: (viewId: string, index: number) => {
          const store = storeOf(table)
          const from = store.views.findIndex(({ id }) => id === viewId)
          const to = Math.max(0, Math.min(index, store.views.length - 1))
          if (from < 0 || from === to) return
          change((store) => {
            const views = [...store.views]
            views.splice(to, 0, ...views.splice(from, 1))
            store.views = views
          })
        },
      },
      table_setDefaultView: {
        fn: (viewId: string | null) =>
          change((store) => {
            store.defaultViewId = findView(store, viewId)?.id ?? null
          }),
      },
      table_deleteView: {
        fn: (viewId: string) =>
          change((store) => {
            store.views = store.views.filter(({ id }) => id !== viewId)
            if (store.activeViewId === viewId) store.activeViewId = null
            if (store.defaultViewId === viewId) store.defaultViewId = null
          }),
      },
      table_retryLoadingViews: {
        fn: () => {
          const store = storeOf(table)
          if (store.state !== "failed") return
          loadViews(table, store, false)
          notify(store)
        },
      },
      table_retrySavingViews: {
        fn: () => {
          const store = storeOf(table)
          if (store.saveState === "failed") storeViews(table, store)
        },
      },
      table_openViews: {
        fn: () => {
          const store = storeOf(table)
          originalLayoutOf(table, store)
          if (store.state === "loading") loadViews(table, store, !store.opened)
          return () => {
            store.load = undefined
          }
        },
      },
      table_subscribeViews: {
        fn: (listener: () => void) => {
          const { listeners } = storeOf(table)
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
      table_getViewsVersion: { fn: () => storeOf(table).version },
    })
  },
}
