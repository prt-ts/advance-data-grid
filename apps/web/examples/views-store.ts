import type { DataGridViews } from "@prt-ts/advance-data-grid/headless"

const storeName = "views"

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("advance-data-grid-saved-views", 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function inStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
) {
  const database = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(storeName, mode)
      const request = run(transaction.objectStore(storeName))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

/** Keeps one Grid's Saved Views in the browser's IndexedDB. */
export const viewsStore = (key: string) => ({
  read: () =>
    inStore<DataGridViews | undefined>("readonly", (store) => store.get(key)),
  write: async (views: DataGridViews) => {
    await inStore("readwrite", (store) => store.put(views, key))
  },
})
