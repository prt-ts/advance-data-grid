import { expect } from "vitest"

/** Stands in for an export `/fluent` doesn't have yet: it fails the test that uses it, not the whole file. */
export function missing(name: string) {
  const standIn = () => {
    // tests/setup.ts fails a test that calls console.error
    if (expect.getState().currentTestName) {
      console.error(`The Fluent Grid has no ${name} yet`)
    }
    return standIn
  }
  return standIn
}
