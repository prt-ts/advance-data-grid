import { version } from "react"
import { version as domVersion } from "react-dom"
import { afterEach, beforeEach, expect, inject, vi } from "vitest"

const errors: string[] = []

expect(version.split(".")[0]).toBe(inject("reactVersion"))
expect(domVersion).toBe(version)

// React reports its warnings with console.error
beforeEach(() => {
  errors.length = 0
  vi.spyOn(console, "error").mockImplementation((...args) => {
    errors.push(args.map(String).join(" "))
  })
})

afterEach(() => {
  expect(errors, "console.error was called").toEqual([])
})

// dnd-kit swallows clicks for 50 ms after a drop: keep that out of the next test
let lastRelease = -Infinity
document.addEventListener(
  "pointerup",
  () => {
    lastRelease = performance.now()
  },
  true
)
afterEach(async () => {
  const left = lastRelease + 60 - performance.now()
  if (left > 0) await new Promise((resolve) => setTimeout(resolve, left))
})
