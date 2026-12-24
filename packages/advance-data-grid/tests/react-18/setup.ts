import { version } from "react"
import { version as domVersion } from "react-dom"
import { beforeEach, expect } from "vitest"

import { notYetPassing } from "./not-yet-passing"

expect(version).toMatch(/^18\./)
expect(domVersion).toBe(version)

// a listed test must fail, so it has to leave the list once it passes
beforeEach(({ task }) => {
  const file = task.file.name.split("/").at(-1)
  if (`${file} > ${task.name}` in notYetPassing) {
    Object.assign(task, { fails: true })
  }
})
