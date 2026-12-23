/** Change listeners in the shape `useSyncExternalStore` takes. */
export class ChangeEmitter {
  private listeners = new Set<() => void>()

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  protected notify() {
    for (const listener of this.listeners) listener()
  }
}
