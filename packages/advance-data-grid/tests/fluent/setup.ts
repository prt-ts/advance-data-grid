import { beforeAll, beforeEach, type RunnerTestCase } from "vitest"

import { notYetPassing } from "./not-yet-passing"

const list = "tests/fluent/not-yet-passing.ts"

const fileName = (path: string) => path.split("/tests/").at(-1)!

const listedIn = (file: string) =>
  Object.values(notYetPassing).flatMap((files) => files[file] ?? [])

// Vitest only accepts a destructured first argument
// eslint-disable-next-line no-empty-pattern
beforeAll(({}, suite) => {
  const file = fileName(suite.file.filepath)
  const names = new Set<string>()
  const collect = (tasks: typeof suite.tasks) => {
    for (const task of tasks) {
      if (task.type === "suite") collect(task.tasks)
      else names.add(task.name)
    }
  }
  collect(suite.file.tasks)
  const unknown = listedIn(file).filter(
    (name) => name !== "*" && !names.has(name)
  )
  if (unknown.length) {
    throw new Error(`${list} names tests ${file} doesn't have: ${unknown}`)
  }
})

beforeEach(({ task, onTestFinished }) => {
  const listed = listedIn(fileName(task.file.filepath))
  if (!listed.includes("*") && !listed.includes(task.name)) return
  onTestFinished(() => {
    if (task.result?.state !== "fail") {
      throw new Error(`This now passes. Take it off ${list}.`)
    }
    // Vitest reads this last, and turns the failure into a pass
    ;(task as RunnerTestCase).fails = true
  })
})
