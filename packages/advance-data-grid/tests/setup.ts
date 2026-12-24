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
