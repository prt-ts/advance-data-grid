import { describe, expect, test } from "vitest"

import { getGridRowModel } from "@/headless/grid-row-model"
import { createInMemoryDataSource } from "@/headless/in-memory-data-source"
import { createGrid } from "./create-grid"

interface Item {
  id: string
  name: string
}

const items: Item[] = Array.from({ length: 25 }, (_, index) => ({
  id: `r${index}`,
  name: `Item ${index}`,
}))
const columns = [{ accessorKey: "name" as const }]
const getRowId = (item: Item) => item.id

const grids = {
  client: (data: Item[]) => createGrid({ data, columns, getRowId }),
  server: (data: Item[]) =>
    createGrid({
      dataSource: createInMemoryDataSource(data),
      serverBlockSize: 10,
      columns,
      getRowId,
    }),
}

describe.each(["client", "server"] as const)("%s Row Model", (kind) => {
  async function load(data: Item[]) {
    const grid = grids[kind](data)
    const model = getGridRowModel(grid)
    model.loadRows(0, 10)
    await expect.poll(() => model.getIsRowCountKnown()).toBe(true)
    return { grid, model }
  }

  test("lays out every row, in order, once its range is loaded", async () => {
    const { model } = await load(items)
    expect(model.getRows()).toHaveLength(25)
    expect(model.getRowCounts()).toEqual({ shown: 25, total: 25 })
    model.loadRows(10, 25)
    await expect.poll(() => model.getRowState(24)).toBe("loaded")
    expect(Array.from(model.getRows(), (row) => row?.id)).toEqual(
      items.map((item) => item.id)
    )
  })

  test("a row's block holds the row", async () => {
    const { model } = await load(items)
    const [start, end] = model.getBlockRange(7)
    expect(start).toBeLessThanOrEqual(7)
    expect(end).toBeGreaterThan(7)
  })

  test("says why there are no rows", async () => {
    const empty = await load([])
    expect(empty.model.getEmptyReason()).toBe("no-rows")

    const { grid, model } = await load(items)
    expect(model.getEmptyReason()).toBeNull()
    grid.setGlobalFilter("nothing like this")
    model.loadRows(0, 10)
    await expect.poll(() => model.getEmptyReason()).toBe("no-matches")
  })
})
