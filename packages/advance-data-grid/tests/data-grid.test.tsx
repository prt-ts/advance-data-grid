import {
  DataGrid,
  DataGridBody,
  DataGridCell,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridRoot,
  DataGridQuickSearch,
  DataGridRow,
  DataGridToolbar,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import {
  createDataGridColumnHelper,
  dataGridFeatures,
  useDataGrid,
} from "@prt-ts/advance-data-grid/headless"
import { expect, test } from "vitest"
import { render, renderHook } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3 },
  { id: "b", product: "Quiet Chair", quantity: 12 },
]

const orderColumns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", dataType: "text" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

test("the ready-made grid shows a header per column and a row per record", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 600 }}
    />
  )

  const grid = screen.getByRole("grid", { name: "Orders" })
  await expect
    .element(grid.getByRole("columnheader", { name: "Product" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("columnheader", { name: "Quantity" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("row", { name: /Quiet Chair/ }))
    .toHaveTextContent("Quiet Chair12")
  await expect
    .element(grid.getByRole("gridcell", { name: "Red Lamp" }))
    .toBeVisible()
})

interface Sale {
  id: string
  amount: number
  share: number
  soldOn: Date
  paid: boolean
}

const sale: Sale = {
  id: "s1",
  amount: 1234.5,
  share: 0.25,
  soldOn: new Date(2024, 2, 5, 14, 30),
  paid: true,
}

const saleColumns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "amount", header: "Amount", dataType: "currency" },
  { accessorKey: "share", header: "Share", dataType: "percent" },
  { accessorKey: "soldOn", header: "Sold on", dataType: "date" },
  {
    id: "soldAt",
    accessorKey: "soldOn",
    header: "Sold at",
    dataType: "datetime",
  },
  { accessorKey: "paid", header: "Paid", dataType: "boolean" },
]

async function renderSale(props: {
  locale?: string
  columns?: DataGridColumnDef<Sale>[]
}) {
  return render(
    <DataGrid
      aria-label="Sales"
      data={[sale]}
      columns={props.columns ?? saleColumns}
      locale={props.locale}
      style={{ height: 200, width: 1000 }}
    />
  )
}

test("column data types format values for the user's locale", async () => {
  const screen = await renderSale({})

  await expect
    .element(screen.getByRole("gridcell", { name: "$1,234.50" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "25%" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "Mar 5, 2024", exact: true }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "Mar 5, 2024, 2:30 PM" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "Yes" }))
    .toBeVisible()
})

test("a locale option formats values for that locale", async () => {
  const screen = await renderSale({ locale: "de-DE" })

  await expect
    .element(screen.getByRole("gridcell", { name: "1.234,50 $" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "25 %" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "05.03.2024", exact: true }))
    .toBeVisible()
})

test("format options and a custom formatter override the data type's default", async () => {
  const screen = await renderSale({
    columns: [
      {
        accessorKey: "amount",
        header: "Amount",
        dataType: "currency",
        formatOptions: { currency: "EUR" },
      },
      {
        accessorKey: "share",
        header: "Share",
        dataType: "percent",
        format: (share, { row }) => `${row.original.id}: ${share * 100} of 100`,
      },
    ],
  })

  await expect
    .element(screen.getByRole("gridcell", { name: "€1,234.50" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "s1: 25 of 100" }))
    .toBeVisible()
})

interface Coordinate {
  n: number
}

const manyRows: Coordinate[] = Array.from({ length: 100_000 }, (_, n) => ({
  n,
}))
const manyColumns: DataGridColumnDef<Coordinate>[] = Array.from(
  { length: 100 },
  (_, c) => ({
    id: `c${c}`,
    header: `Column ${c + 1}`,
    size: 120,
    accessorFn: (row: Coordinate) => `R${row.n + 1}C${c + 1}`,
  })
)

async function renderLargeGrid() {
  return render(
    <DataGrid
      aria-label="Large"
      data={manyRows}
      columns={manyColumns}
      rowHeight={36}
      headerHeight={40}
      style={{ height: 400, width: 800 }}
    />
  )
}

test("only the on-screen rows and columns of 100k × 100 are in the page", async () => {
  const screen = await renderLargeGrid()
  const grid = screen.getByRole("grid", { name: "Large" })

  await expect
    .element(grid.getByRole("gridcell", { name: "R1C1", exact: true }))
    .toBeVisible()
  expect(grid.getByRole("row").elements().length).toBeLessThan(30)
  expect(grid.getByRole("columnheader").elements().length).toBeLessThan(15)
  expect(grid.getByRole("gridcell").elements().length).toBeLessThan(30 * 15)

  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = scroller.scrollHeight
  scroller.scrollLeft = scroller.scrollWidth

  await expect
    .element(grid.getByRole("gridcell", { name: "R100000C100" }))
    .toBeVisible()
  await expect
    .element(grid.getByRole("columnheader", { name: "Column 100" }))
    .toBeVisible()
  expect(
    grid.getByRole("gridcell", { name: "R1C1", exact: true }).query()
  ).toBeNull()
  expect(grid.getByRole("row").elements().length).toBeLessThan(30)
  expect(grid.getByRole("gridcell").elements().length).toBeLessThan(30 * 15)
})

test("the grid exposes row and column counts and positions for assistive technology", async () => {
  const screen = await renderLargeGrid()
  const grid = screen.getByRole("grid", { name: "Large" })

  await expect.element(grid).toHaveAttribute("aria-rowcount", "100001")
  await expect.element(grid).toHaveAttribute("aria-colcount", "100")
  await expect
    .element(grid.getByRole("row", { name: /^Column 1 Column 2 / }))
    .toHaveAttribute("aria-rowindex", "1")
  await expect
    .element(grid.getByRole("columnheader", { name: "Column 2", exact: true }))
    .toHaveAttribute("aria-colindex", "2")
  await expect
    .element(grid.getByRole("row", { name: /R1C1/ }))
    .toHaveAttribute("aria-rowindex", "2")

  const scroller = grid.element() as HTMLElement
  scroller.scrollTop = scroller.scrollHeight
  scroller.scrollLeft = scroller.scrollWidth

  const lastCell = grid.getByRole("gridcell", { name: "R100000C100" })
  await expect.element(lastCell).toHaveAttribute("aria-colindex", "100")
  await expect
    .element(grid.getByRole("row", { name: /R100000C100/ }))
    .toHaveAttribute("aria-rowindex", "100001")
})

// React ids differ per mount; React 18 writes them as :r1:
const markup = (element: Element) =>
  element.outerHTML.replace(/_r_\w+_|:r\w+:/g, "_r_id_")

function BuildingBlockGrid() {
  const grid = useDataGrid({
    data: orders,
    columns: orderColumns,
    getRowId: (order) => order.id,
  })
  return (
    <DataGridRoot
      grid={grid}
      aria-label="Orders"
      style={{ height: 300, width: 600 }}
    >
      <DataGridHeader>
        {(header) => <DataGridHeaderCell header={header} />}
      </DataGridHeader>
      <DataGridBody>
        {(row) => (
          <DataGridRow row={row}>
            {(cell) => <DataGridCell cell={cell} />}
          </DataGridRow>
        )}
      </DataGridBody>
    </DataGridRoot>
  )
}

test("a layout built from the building blocks matches the ready-made grid", async () => {
  const blocks = await render(<BuildingBlockGrid />)
  const fromBlocks = blocks.getByRole("grid", { name: "Orders" })
  await expect
    .element(fromBlocks.getByRole("gridcell", { name: "Quiet Chair" }))
    .toBeVisible()
  const blocksMarkup = markup(fromBlocks.element())
  await blocks.unmount()

  const ready = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      style={{ height: 300, width: 600 }}
    />
  )
  const readyMade = ready.getByRole("grid", { name: "Orders" })
  await expect
    .element(readyMade.getByRole("gridcell", { name: "Quiet Chair" }))
    .toBeVisible()
  expect(markup(readyMade.element())).toBe(blocksMarkup)
})

test("building block slots replace a row's cells and a header's content", async () => {
  function CustomGrid() {
    const grid = useDataGrid({
      data: orders,
      columns: orderColumns,
      getRowId: (order) => order.id,
    })
    return (
      <DataGridRoot
        grid={grid}
        aria-label="Orders"
        style={{ height: 300, width: 600 }}
      >
        <DataGridHeader>
          {(header) => (
            <DataGridHeaderCell header={header}>
              {header.column.id.toUpperCase()}
            </DataGridHeaderCell>
          )}
        </DataGridHeader>
        <DataGridBody>
          {(row) => (
            <DataGridRow row={row}>
              {(cell) => (
                <DataGridCell cell={cell}>
                  {cell.column.id === "quantity"
                    ? `${cell.getFormattedValue()} pcs`
                    : undefined}
                </DataGridCell>
              )}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGridRoot>
    )
  }
  const screen = await render(<CustomGrid />)

  await expect
    .element(screen.getByRole("columnheader", { name: "QUANTITY" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "12 pcs" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "Red Lamp" }))
    .toBeVisible()
})

test("a column's cell renderer receives the typed row", async () => {
  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={[
        { accessorKey: "product", header: "Product" },
        {
          id: "summary",
          header: "Summary",
          cell: ({ row }) => (
            <strong>{`${row.original.quantity} × ${row.original.product}`}</strong>
          ),
        },
      ]}
      style={{ height: 300, width: 600 }}
    />
  )

  await expect
    .element(screen.getByRole("gridcell", { name: "12 × Quiet Chair" }))
    .toBeVisible()
})

test("the headless hook gives the consumer rows with formatted values", async () => {
  const { result } = await renderHook(() =>
    useDataGrid({
      data: [sale],
      columns: saleColumns,
      getRowId: (row) => row.id,
      locale: "en-US",
    })
  )

  const [row] = result.current.getRowModel().rows
  expect(row?.id).toBe("s1")
  expect(row?.getAllCells().map((cell) => cell.getFormattedValue())).toEqual([
    "$1,234.50",
    "25%",
    "Mar 5, 2024",
    "Mar 5, 2024, 2:30 PM",
    "Yes",
  ])
  expect(result.current.getColumn("amount")?.getDataType()).toBe("currency")
})

test("the column helper carries the row and value types into formatters and renderers", async () => {
  const helper = createDataGridColumnHelper<Order>()
  const columns = helper.columns([
    helper.accessor("quantity", {
      header: "Quantity",
      dataType: "number",
      format: (quantity, { row }) =>
        `${quantity.toFixed(1)} (${row.original.product})`,
    }),
    helper.accessor("product", {
      header: "Product",
      cell: ({ getValue, row }) =>
        `${getValue().toUpperCase()} #${row.original.id}`,
    }),
    helper.display({
      id: "check",
      header: "Check",
      // @ts-expect-error rows have no weight field
      cell: ({ row }) => row.original.weight,
    }),
  ])
  // @ts-expect-error rows have no weight field
  helper.accessor("weight", {})
  // @ts-expect-error quantity is a number, not text
  helper.accessor("quantity", { format: (quantity) => quantity.toUpperCase() })

  const screen = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      style={{ height: 300, width: 600 }}
    />
  )

  await expect
    .element(screen.getByRole("gridcell", { name: "12.0 (Quiet Chair)" }))
    .toBeVisible()
  await expect
    .element(screen.getByRole("gridcell", { name: "RED LAMP #a" }))
    .toBeVisible()
})

test("a consumer can leave capabilities out of the headless hook", async () => {
  const {
    rowSortingFeature: _sorting,
    sortedRowModel: _sortedRowModel,
    ...features
  } = dataGridFeatures
  const { result } = await renderHook(() =>
    useDataGrid({
      data: orders,
      columns: orderColumns,
      getRowId: (row) => row.id,
      features,
    })
  )

  expect(result.current.setSorting).toBeUndefined()
  expect(result.current.getColumn("quantity")?.getCanSort).toBeUndefined()
  expect(result.current.getRowModel().rows.map((row) => row.id)).toEqual([
    "a",
    "b",
  ])
  expect(
    result.current
      .getCoreRowModel()
      .rows[0]?.getAllCells()[1]
      ?.getFormattedValue()
  ).toBe("3")
})

function ToolbarBlocks() {
  const grid = useDataGrid({
    data: orders,
    columns: orderColumns,
    getRowId: (order) => order.id,
  })
  return (
    <>
      <DataGridToolbar>
        <DataGridQuickSearch grid={grid} className="ms-auto w-56" />
      </DataGridToolbar>
      <DataGridRoot grid={grid} aria-label="Orders" style={{ height: 300 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
    </>
  )
}

test("the toolbar building block matches the ready-made grid's toolbar", async () => {
  const blocks = await render(<ToolbarBlocks />)
  const toolbar = () => {
    const toolbar = document
      .querySelector('[data-slot="data-grid-toolbar"]')!
      .cloneNode(true) as Element
    // each UI places the search box with its own classes
    toolbar
      .querySelector('[data-slot="data-grid-quick-search"]')!
      .removeAttribute("class")
    return toolbar
  }
  await expect.element(blocks.getByRole("searchbox")).toBeVisible()
  const blocksMarkup = markup(toolbar())
  await blocks.unmount()

  const ready = await render(
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={orderColumns}
      getRowId={(order) => order.id}
      quickSearch
      style={{ height: 300 }}
    />
  )
  await expect.element(ready.getByRole("searchbox")).toBeVisible()
  expect(markup(toolbar())).toBe(blocksMarkup)
})
