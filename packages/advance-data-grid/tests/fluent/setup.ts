// Fluent replaces ResizeObserver with one that does nothing when NODE_ENV is "test"
const { ResizeObserver } = window
Object.defineProperty(window, "ResizeObserver", {
  get: () => ResizeObserver,
  set: () => {},
})
