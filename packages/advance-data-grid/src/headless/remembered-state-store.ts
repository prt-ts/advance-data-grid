import type { DataGridLayout } from "@/headless/grid-layout-feature"

/** Where the user was in the Grid. */
export interface RememberedScroll {
  left: number
  /** The first row in view and how far it is scrolled off; left out at the top. */
  row?: { id: string | undefined; index: number; offset: number }
}

export interface RememberedState {
  layout: DataGridLayout
  /** State outside the layout: search, page, expanded rows and the focused cell. */
  slices: Record<string, unknown>
  viewId: string | null
  scroll?: RememberedScroll
}

interface Entry {
  state: RememberedState
  expiresAt: number
}

const databaseName = "advance-data-grid"
const storeName = "remembered-state"

// instant for a user who comes back without a page load; IndexedDB is for the rest
const memory = new Map<string, Entry>()
const clearListeners = new Set<(key: string | undefined) => void>()

let ownTabId: string | undefined
function tabId() {
  if (ownTabId) return ownTabId
  const name = "advance-data-grid-tab"
  ownTabId = sessionStorage.getItem(name) ?? undefined
  if (!ownTabId) {
    ownTabId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
    sessionStorage.setItem(name, ownTabId)
  }
  return ownTabId
}

let database: Promise<IDBDatabase> | undefined
function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      request.result
        .createObjectStore(storeName)
        .createIndex("expiresAt", "expiresAt")
    }
    request.onsuccess = () => {
      // lets another tab delete or upgrade the database
      request.result.onversionchange = () => {
        request.result.close()
        database = undefined
      }
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  }).catch((error: unknown) => {
    database = undefined
    throw error
  })
  return database
}

async function inStore<T>(
  run: (store: IDBObjectStore) => IDBRequest<T> | undefined,
  { commit = false } = {}
) {
  const opened = await openDatabase()
  return new Promise<T | undefined>((resolve, reject) => {
    const transaction = opened.transaction(storeName, "readwrite")
    const request = run(transaction.objectStore(storeName))
    // a page that is closing drops a transaction it has not committed
    if (commit) transaction.commit?.()
    transaction.oncomplete = () => resolve(request?.result)
    transaction.onabort = () => reject(transaction.error)
  })
}

// forgetting the user's place must never break the Grid
const ignoreFailure = () => undefined

function deleteAll(source: IDBObjectStore | IDBIndex, range?: IDBKeyRange) {
  const request = source.openCursor(range)
  request.onsuccess = () => {
    request.result?.delete()
    request.result?.continue()
  }
}

const freshState = (entry: Entry | undefined) =>
  entry && entry.expiresAt > Date.now() ? entry.state : undefined

/** Takes the state kept in memory; undefined when there is none. */
export function takeFromMemory(key: string) {
  const state = freshState(memory.get(key))
  memory.delete(key)
  return state
}

/** Takes the state this browser tab stored, and removes what has expired. */
export async function takeFromDatabase(key: string) {
  try {
    const id = [tabId(), key]
    const entry = await inStore<Entry | undefined>((store) => {
      const request = store.get(id) as IDBRequest<Entry | undefined>
      store.delete(id)
      deleteAll(store.index("expiresAt"), IDBKeyRange.upperBound(Date.now()))
      return request
    })
    return freshState(entry)
  } catch {
    return undefined
  }
}

export function storeState(
  key: string,
  state: RememberedState,
  expiresAfter: number,
  { leaving }: { leaving: boolean }
) {
  const entry: Entry = { state, expiresAt: Date.now() + expiresAfter }
  if (leaving) memory.set(key, entry)
  // at once, so a Grid that opens next finds or drops this one
  void inStore((store) => store.put(entry, [tabId(), key]), {
    commit: true,
  }).catch(ignoreFailure)
}

export function onStateCleared(listener: (key: string | undefined) => void) {
  clearListeners.add(listener)
  return () => clearListeners.delete(listener)
}

/**
 * Forgets what Grids with `rememberState` stored on this device: one key's state, or all of it.
 * Call it when the user signs out. Grids on screen stop remembering until they open again.
 */
export async function clearRememberedState(key?: string): Promise<void> {
  if (key === undefined) memory.clear()
  else memory.delete(key)
  for (const listener of clearListeners) listener(key)
  if (typeof indexedDB === "undefined") return
  await inStore((store) => {
    if (key === undefined) return store.clear()
    const request = store.openKeyCursor()
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      if (Array.isArray(cursor.key) && cursor.key[1] === key) {
        store.delete(cursor.primaryKey)
      }
      cursor.continue()
    }
    return undefined
  })
}
