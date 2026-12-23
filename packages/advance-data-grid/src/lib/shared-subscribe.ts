interface Source {
  subscribe: (listener: () => void) => { unsubscribe: () => void }
}

type Subscribe = (listener: () => void) => () => void

const cache = new WeakMap<object, Map<string, Subscribe>>()

/** One subscription to the named atoms for all listeners, so thousands of cells stay cheap to mount. Same function every call. */
export function sharedSubscribe<TName extends string>(
  atoms: Partial<Record<TName, Source>>,
  ...names: TName[]
): Subscribe {
  let subscribers = cache.get(atoms)
  if (!subscribers) cache.set(atoms, (subscribers = new Map()))
  const key = names.join()
  let subscribe = subscribers.get(key)
  if (!subscribe) {
    subscribe = createSubscribe(names.flatMap((name) => atoms[name] ?? []))
    subscribers.set(key, subscribe)
  }
  return subscribe
}

function createSubscribe(sources: Source[]): Subscribe {
  // keyed by object so the same function can subscribe twice
  const listeners = new Set<{ notify: () => void }>()
  let subscriptions: { unsubscribe: () => void }[] = []
  const notify = () => {
    for (const listener of [...listeners]) {
      if (listeners.has(listener)) listener.notify()
    }
  }
  return (listener) => {
    const entry = { notify: listener }
    listeners.add(entry)
    if (listeners.size === 1) {
      subscriptions = sources.map((source) => source.subscribe(notify))
    }
    return () => {
      if (!listeners.delete(entry) || listeners.size > 0) return
      subscriptions.forEach((subscription) => subscription.unsubscribe())
      subscriptions = []
    }
  }
}
