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

const tabIdName = "advance-data-grid-tab"
let ownTabId: string | undefined
function tabId() {
  if (ownTabId) return ownTabId
  const id =
    sessionStorage.getItem(tabIdName) ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  // a duplicated tab gets a copy of sessionStorage, so the id is only there while the page is away
  const keep = () => {
    if (document.visibilityState === "hidden") {
      sessionStorage.setItem(tabIdName, id)
    } else sessionStorage.removeItem(tabIdName)
  }
  keep()
  document.addEventListener("visibilitychange", keep)
  window.addEventListener("pageshow", keep)
  window.addEventListener("pagehide", () =>
    sessionStorage.setItem(tabIdName, id)
  )
  ownTabId = id
  return id
}

// a storage event reaches the other tabs
const clearSignal = "advance-data-grid-clear"
const lookups = new Set<{ key: string; cleared: boolean }>()
let listening = false
function listenForClears() {
  if (listening) return
  listening = true
  window.addEventListener("storage", (event) => {
    if (event.key !== clearSignal || !event.newValue) return
    const { key } = JSON.parse(event.newValue) as { key?: string }
    forget(key)
  })
}

function forget(key: string | undefined) {
  if (key === undefined) memory.clear()
  else memory.delete(key)
  for (const lookup of lookups) {
    if (key === undefined || key === lookup.key) lookup.cleared = true
  }
  for (const listener of clearListeners) listener(key)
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
  listenForClears()
  const lookup = { key, cleared: false }
  lookups.add(lookup)
  try {
    const id = [tabId(), key]
    const entry = await inStore<Entry | undefined>((store) => {
      const request = store.get(id) as IDBRequest<Entry | undefined>
      store.delete(id)
      deleteAll(store.index("expiresAt"), IDBKeyRange.upperBound(Date.now()))
      return request
    })
    return lookup.cleared ? undefined : freshState(entry)
  } catch {
    return undefined
  } finally {
    lookups.delete(lookup)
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
 * Call it when the user signs out. Grids on screen, in every tab, stop remembering until they open again.
 */
export async function clearRememberedState(key?: string): Promise<void> {
  forget(key)
  try {
    localStorage.setItem(clearSignal, JSON.stringify({ key, at: Date.now() }))
    localStorage.removeItem(clearSignal)
  } catch {
    // storage is blocked: there are no other tabs to tell
  }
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
