import { expect, test } from "vitest"

import {
  makeSampleRows,
  sampleFields,
  sampleStatuses,
  type SampleDataType,
} from "./index"

test("makes the number of rows asked for", () => {
  expect(makeSampleRows(0)).toHaveLength(0)
  expect(makeSampleRows(3)).toHaveLength(3)
  expect(makeSampleRows(10_000)).toHaveLength(10_000)
})

test("the same seed makes the same rows and another seed makes different rows", () => {
  expect(makeSampleRows(50, { seed: 42 })).toEqual(
    makeSampleRows(50, { seed: 42 })
  )
  expect(makeSampleRows(50, { seed: 42 })).not.toEqual(
    makeSampleRows(50, { seed: 7 })
  )
})

test("rows have unique ids", () => {
  const ids = makeSampleRows(1_000).map((row) => row.id)
  expect(new Set(ids).size).toBe(1_000)
})

test("fields cover every column data type", () => {
  expect(sampleFields.map((field) => field.dataType).sort()).toEqual([
    "boolean",
    "currency",
    "date",
    "datetime",
    "number",
    "percent",
    "select",
    "text",
  ])
})

test("each value fits its field's data type", () => {
  const fits: Record<SampleDataType, (value: unknown) => boolean> = {
    text: (value) => typeof value === "string" && value.length > 0,
    number: (value) => Number.isInteger(value),
    currency: (value) =>
      typeof value === "number" && /^\d+(\.\d{1,2})?$/.test(String(value)),
    percent: (value) => typeof value === "number" && value >= 0 && value <= 1,
    date: (value) =>
      value instanceof Date &&
      value.getHours() === 0 &&
      value.getMinutes() === 0,
    datetime: (value) =>
      value instanceof Date && !Number.isNaN(value.getTime()),
    boolean: (value) => typeof value === "boolean",
    select: (value) => (sampleStatuses as readonly unknown[]).includes(value),
  }

  for (const row of makeSampleRows(500, { seed: 3 })) {
    for (const field of sampleFields) {
      expect(
        fits[field.dataType](row[field.key]),
        `${field.key} = ${String(row[field.key])}`
      ).toBe(true)
    }
  }
})

test("boolean and select values vary across rows", () => {
  const rows = makeSampleRows(200)
  expect(new Set(rows.map((row) => row.inStock))).toEqual(
    new Set([true, false])
  )
  expect(new Set(rows.map((row) => row.status))).toEqual(
    new Set(sampleStatuses)
  )
})
