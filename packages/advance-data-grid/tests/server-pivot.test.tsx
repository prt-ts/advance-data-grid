import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import {
  createInMemoryDataSource,
  type DataGridDataSource,
  type DataGridRowsRequest,
  type DataGridRowsResult,
  type PivotState,
} from "@prt-ts/advance-data-grid/headless"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  product: string
  units: number
}

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

const box = { height: 400, width: 1200 }

type Request = Omit<DataGridRowsRequest, "signal">
type Screen = Awaited<ReturnType<typeof render>>

function recordingServer(
  answer: (request: Request) => DataGridRowsResult<Sale>
) {
  const requests: Request[] = []
  const dataSource: DataGridDataSource<Sale> = {
    getRows: async (request) => {
      const { signal: _signal, ...rest } = request
      requests.push(rest)
      return answer(rest)
    },
  }
  return { dataSource, requests }
}

function headerTexts(screen: Screen, rowIndex: number) {
  return screen
    .getByRole("columnheader")
    .elements()
    .filter(
      (header) =>
        header.closest("[role=row]")?.getAttribute("aria-rowindex") ===
          String(rowIndex) && header.getAttribute("aria-hidden") !== "true"
    )
    .map((header) => header.textContent)
}

function rowTexts(screen: Screen) {
  return screen
    .getByRole("row")
    .elements()
    .filter((row) => row.querySelector("[role=gridcell]"))
    .map((row) =>
      [...row.querySelectorAll("[role=gridcell]")].map(
        (cell) => cell.textContent
      )
    )
}

test("a server pivot sends the pivot and value columns and builds pivot columns from the result columns it returns", async () => {
  const { dataSource, requests } = recordingServer(() => ({
    rows: [
      { region: "North", chair: 2, lamp: 10, all: 12 },
      { region: "South", chair: 5, all: 5 },
    ] as unknown as Sale[],
    rowCount: 2,
    pivotResultColumns: [
      { keys: ["Chair"], valueColumnId: "units", field: "chair" },
      { keys: ["Lamp"], valueColumnId: "units", field: "lamp" },
      { keys: null, valueColumnId: "units", field: "all" },
    ],
  }))
  const screen = await render(
    <DataGrid
      aria-label="Sales"
      columns={columns}
      dataSource={dataSource}
      initialState={{
        grouping: ["region"],
        pivot: { enabled: true, columns: ["product"], values: ["units"] },
      }}
      style={box}
    />
  )

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Chair", "Lamp", "Total"])
  expect(headerTexts(screen, 2)).toEqual([
    "Region",
    "Sum of Units",
    "Sum of Units",
    "Sum of Units",
  ])
  await expect
    .poll(() => rowTexts(screen))
    .toEqual([
      ["North", "2", "10", "12"],
      ["South", "5", "", "5"],
    ])
  // the deepest Group Rows of a pivot have no data rows to open
  expect(
    screen.getByRole("button", { name: /Expand/ }).elements()
  ).toHaveLength(0)
  expect(requests).toEqual([
    {
      startRow: 0,
      endRow: 100,
      sorting: [],
      columnFilters: [],
      quickSearch: "",
      advancedFilter: null,
      grouping: ["region"],
      groupKeys: [],
      aggregations: { units: "sum" },
      pivot: { columns: ["product"], values: ["units"] },
    },
  ])
})

const sales: Sale[] = [
  { id: "1", region: "North", product: "Lamp", units: 3 },
  { id: "2", region: "South", product: "Chair", units: 5 },
  { id: "3", region: "North", product: "Chair", units: 2 },
  { id: "4", region: "North", product: "Lamp", units: 7 },
]

test("changing pivot settings clears the cache and asks the Data Source again", async () => {
  const inMemory = createInMemoryDataSource(sales)
  const requests: Request[] = []
  const dataSource: DataGridDataSource<Sale> = {
    getRows: (request) => {
      const { signal: _signal, ...rest } = request
      requests.push(rest)
      return inMemory.getRows(request)
    },
  }
  function Host() {
    const [pivot, setPivot] = useState<PivotState>({
      enabled: true,
      columns: ["product"],
      values: ["units"],
    })
    return (
      <>
        <button
          onClick={() =>
            setPivot((old) => ({
              ...old,
              columns: ["region"],
              values: ["units"],
            }))
          }
        >
          Pivot by region
        </button>
        <DataGrid
          aria-label="Sales"
          columns={columns}
          dataSource={dataSource}
          state={{ pivot }}
          onPivotChange={setPivot}
          getRowId={(sale) => sale.id}
          initialState={{ columnAggregation: { units: "max" } }}
          style={box}
        />
      </>
    )
  }
  const screen = await render(<Host />)

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["Chair", "Lamp", "Total"])
  await expect.poll(() => rowTexts(screen)).toEqual([["5", "7", "7"]])
  expect(requests.at(-1)).toMatchObject({
    grouping: [],
    aggregations: { units: "max" },
    pivot: { columns: ["product"], values: ["units"] },
  })

  await userEvent.click(screen.getByRole("button", { name: "Pivot by region" }))

  await expect
    .poll(() => headerTexts(screen, 1))
    .toEqual(["North", "South", "Total"])
  await expect.poll(() => rowTexts(screen)).toEqual([["7", "5", "7"]])
  expect(requests).toHaveLength(2)
  expect(requests[1]).toMatchObject({
    startRow: 0,
    pivot: { columns: ["region"], values: ["units"] },
  })
})
